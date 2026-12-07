import { AfterViewInit, Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { AuthService } from '../../services/auth-service';
import { MaestrosService } from '../../services/maestros-service';

export interface MaestroFila {
  id: number;
  id_trabajador?: string;
  fecha_nacimiento?: string;
  telefono?: string;
  rfc?: string;
  cubiculo?: string;
  area_investigacion?: string;
  materias_array?: string;
  materias_json?: string[];
  user: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    is_active: boolean;
  };
}

@Component({
  selector: 'app-maestros-screen',
  standalone: true,
  imports: [
    ...SHARED_IMPORTS,
    PageHeader,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatSnackBarModule,
  ],
  templateUrl: './maestros-screen.html',
  styleUrl: './maestros-screen.scss',
})
export class MaestrosScreen implements OnInit, AfterViewInit {
  private authService = inject(AuthService);
  private maestrosService = inject(MaestrosService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  @ViewChild(MatPaginator) paginator?: MatPaginator;
  @ViewChild(MatSort) sort?: MatSort;
  @ViewChild('confirmarEliminarTpl') confirmarEliminarTpl?: TemplateRef<unknown>;

  rol: string = '';
  name_user: string = '';
  currentUserId: number | null = null;
  cargando: boolean = false;
  dataSource = new MatTableDataSource<MaestroFila>([]);
  displayedColumns: string[] = [
    'id_trabajador',
    'nombre',
    'apellidos',
    'email',
    'fecha_nacimiento',
    'telefono',
    'rfc',
    'cubiculo',
    'area_investigacion',
    'materias',
    'editar',
    'eliminar',
  ];

  ngOnInit(): void {
    this.rol = (this.authService.getUserRole() || '').toLowerCase();
    this.name_user = this.authService.getUserCompleteName() || '';
    this.currentUserId = Number(this.authService.getUserId()) || null;

    this.dataSource.filterPredicate = (data: MaestroFila, filter: string) => {
      const termino = filter.trim().toLowerCase();
      const nombre = (data.user?.first_name || '').toLowerCase();
      const apellidos = (data.user?.last_name || '').toLowerCase();
      return nombre.includes(termino) || apellidos.includes(termino);
    };

    this.cargarMaestros();
  }

  ngAfterViewInit(): void {
    this.vincularTabla();
  }

  private vincularTabla(): void {
    if (this.paginator) {
      this.dataSource.paginator = this.paginator;
    }
    if (this.sort) {
      this.dataSource.sort = this.sort;
    }
  }

  private mostrarAviso(mensaje: string, duracion: number = 3500): void {
    this.snackBar.open(mensaje, '×', {
      duration: duracion,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }

  applyFilter(event: Event): void {
    const valor = (event.target as HTMLInputElement)?.value ?? '';
    this.dataSource.filter = valor.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  cargarMaestros(): void {
    this.cargando = true;
    const serviceAny = this.maestrosService as unknown as {
      obtenerListaMaestros: () => Observable<MaestroFila[]>;
    };

    serviceAny.obtenerListaMaestros().subscribe({
      next: (res: MaestroFila[]) => {
        const lista = Array.isArray(res) ? res : [];
        this.dataSource.data = lista.map((m) => {
          if (Array.isArray(m.materias_json)) {
            return m;
          }
          try {
            const parsed = m.materias_array ? JSON.parse(m.materias_array) : [];
            return { ...m, materias_json: Array.isArray(parsed) ? parsed : [] };
          } catch {
            return { ...m, materias_json: [] };
          }
        });
        this.cargando = false;
        setTimeout(() => this.vincularTabla());
      },
      error: (err: unknown) => {
        console.error('Error al cargar maestros:', err);
        this.cargando = false;
        this.mostrarAviso('Error al cargar la lista de maestros');
      },
    });
  }

  public goEditar(idMaestro: number, _idUsuario?: number): void {
    if (this.rol !== 'administrador') {
      this.mostrarAviso('No tienes permisos para editar maestros');
      return;
    }
    this.router.navigate(['/registro-usuarios', 'maestro', idMaestro]);
  }

  delete(idMaestro: number, idUsuario?: number): void {
    if (this.rol !== 'administrador') {
      this.mostrarAviso('No tienes permisos para eliminar maestros');
      return;
    }

    if (idUsuario && idUsuario === this.currentUserId) {
      this.mostrarAviso('No puedes eliminar tu propia cuenta activa');
      return;
    }

    const maestro = this.dataSource.data.find((m) => m.id === idMaestro);
    const nombreCompleto = `${maestro?.user?.first_name ?? ''} ${maestro?.user?.last_name ?? ''}`.trim();
    const mensaje = `¿Eliminar al maestro "${nombreCompleto || idMaestro}"?`;

    if (this.confirmarEliminarTpl) {
      const ref = this.snackBar.openFromTemplate(this.confirmarEliminarTpl, {
        duration: 8000,
        horizontalPosition: 'end',
        verticalPosition: 'top',
        data: {
          mensaje,
          onConfirm: () => {
            ref.dismiss();
            this.ejecutarEliminacionMaestro(idMaestro);
          },
          onCancel: () => ref.dismiss(),
        },
      });
    } else {
      this.ejecutarEliminacionMaestro(idMaestro);
    }
  }

  private ejecutarEliminacionMaestro(idMaestro: number): void {
    const serviceAny = this.maestrosService as unknown as {
      eliminarMaestro: (id: number) => Observable<unknown>;
    };

    serviceAny.eliminarMaestro(idMaestro).subscribe({
      next: () => {
        this.dataSource.data = this.dataSource.data.filter((m) => m.id !== idMaestro);
        this.mostrarAviso('Maestro eliminado correctamente');
      },
      error: (err: unknown) => {
        console.error('Error al eliminar maestro:', err);
        const httpErr = err as { error?: { detail?: string; message?: string } };
        this.mostrarAviso(
          httpErr?.error?.detail || httpErr?.error?.message || 'No se pudo eliminar el maestro'
        );
      },
    });
  }
}
