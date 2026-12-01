import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AdministradoresService } from '../../services/administradores-service';
import { AuthService } from '../../services/auth-service';
import { AdministradorApi } from '../../interfaces/usuarios.interfaces';
import { PageHeader } from '../../partials/page-header/page-header';

@Component({
  selector: 'app-admin-screen',
  standalone: true,
  imports: [CommonModule, PageHeader],
  templateUrl: './admin-screen.html',
  styleUrl: './admin-screen.scss',
})
export class AdminScreen implements OnInit {
  private administradoresService = inject(AdministradoresService);
  private authService = inject(AuthService);
  private router = inject(Router);

  public listaAdmins: AdministradorApi[] = [];
  public cargando = true;
  public name_user = '';
  public rol = '';

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName() || 'Administrador';
    this.rol = this.authService.getUserRole() || 'administrador';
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
      },
    });
  }

  public goEditar(id: number): void {
    this.router.navigate(['/registro-usuarios', 'administrador', id]);
  }

  public delete(id: number): void {
    console.log('Eliminar administrador con ID:', id);
  }
}
