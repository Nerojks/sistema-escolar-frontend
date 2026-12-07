import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AdministradoresService } from '../../services/administradores-service';
import { AuthService } from '../../services/auth-service';
import { AdministradorApi } from '../../interfaces/usuarios.interfaces';
import { PageHeader } from '../../partials/page-header/page-header';

@Component({
  selector: 'app-admin-screen',
  standalone: true,
  imports: [CommonModule, PageHeader, MatSnackBarModule],
  templateUrl: './admin-screen.html',
  styleUrl: './admin-screen.scss',
})
export class AdminScreen implements OnInit {
  private administradoresService = inject(AdministradoresService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  @ViewChild('confirmarEliminarTpl') confirmarEliminarTpl?: TemplateRef<unknown>;

  public listaAdmins: AdministradorApi[] = [];
  public cargando = true;
  public name_user = '';
  public rol = '';
  public currentUserId = 0;

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName() || 'Administrador';
    this.rol = (this.authService.getUserRole() || 'administrador').toLowerCase();
    this.currentUserId = Number(this.authService.getUserId()) || 0;
    this.obtenerUsuarios();
  }

  public obtenerUsuarios(): void {
    this.cargando = true;
    this.administradoresService.obtenerListaAdmins().subscribe({
      next: (res: AdministradorApi[]) => {
        this.listaAdmins = Array.isArray(res) ? res : [];
        this.administradoresService.listaAdmins = this.listaAdmins;
        this.cargando = false;
      },
      error: (err: unknown) => {
        console.error('Error al cargar administradores:', err);
        this.listaAdmins = [];
        this.cargando = false;
        this.mostrarAviso('No se pudieron cargar los administradores');
      },
    });
  }

  public goEditar(id: number): void {
    if (this.rol !== 'administrador') {
      this.mostrarAviso('No tienes permisos para editar administradores');
      return;
    }
    this.router.navigate(['/registro-usuarios', 'administrador', id]);
  }

  public delete(id: number, idUsuario?: number): void {
    if (this.rol !== 'administrador') {
      this.mostrarAviso('No tienes permisos para desactivar administradores');
      return;
    }

    const adminObjetivo = this.listaAdmins.find((a) => a.id === id);
    const idUsuarioObjetivo = Number(idUsuario ?? adminObjetivo?.user?.id ?? 0);

    if (this.currentUserId > 0 && idUsuarioObjetivo > 0 && idUsuarioObjetivo === this.currentUserId) {
      this.mostrarAviso('No puedes desactivar tu propio usuario');
      return;
    }

    const nombreCompleto = adminObjetivo
      ? `${adminObjetivo.user?.first_name ?? ''} ${adminObjetivo.user?.last_name ?? ''}`.trim()
      : '';
    const etiqueta = nombreCompleto ? `administrador "${nombreCompleto}"` : `administrador #${id}`;

    if (!this.confirmarEliminarTpl) {
      this.ejecutarDesactivacion(id);
      return;
    }

    const snackRef = this.snackBar.openFromTemplate(this.confirmarEliminarTpl, {
      duration: 8000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      data: {
        mensaje: `¿Seguro que deseas desactivar al ${etiqueta}?`,
        onConfirm: () => {
          snackRef.dismiss();
          this.ejecutarDesactivacion(id);
        },
        onCancel: () => {
          snackRef.dismiss();
        },
      },
    });
  }

  private ejecutarDesactivacion(id: number): void {
    this.administradoresService.desactivarAdmin(id, false).subscribe({
      next: () => {
        this.mostrarAviso('Administrador desactivado correctamente');
        this.obtenerUsuarios();
      },
      error: (err: unknown) => {
        console.error('Error al desactivar administrador:', err);
        this.mostrarAviso('No se pudo desactivar al administrador');
      },
    });
  }

  private mostrarAviso(mensaje: string): void {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: 3500,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }
}
