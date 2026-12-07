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
import { AlumnosService } from '../../services/alumnos-service';

export interface AlumnoFila {
  id: number;
  matricula?: string;
  fecha_nacimiento?: string;
  curp?: string;
  rfc?: string;
  edad?: number | string;
  telefono?: string;
  ocupacion?: string;
  user: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    is_active: boolean;
  };
}

@Component({
  selector: 'app-alumnos-screen',
  standalone: true,
  imports: [
    ...SHARED_IMPORTS,
    PageHeader,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatSnackBarModule,
  ],
  templateUrl: './alumnos-screen.html',
  styleUrl: './alumnos-screen.scss',
})
export class AlumnosScreen implements OnInit, AfterViewInit {
  private authService = inject(AuthService);
  private alumnosService = inject(AlumnosService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  @ViewChild(MatPaginator) paginator?: MatPaginator;
  @ViewChild(MatSort) sort?: MatSort;
  @ViewChild('confirmarEliminarTpl') confirmarEliminarTpl?: TemplateRef<unknown>;

  rol: string = '';
  name_user: string = '';
  currentUserId: number | null = null;
  cargando: boolean = false;
  dataSource = new MatTableDataSource<AlumnoFila>([]);
  displayedColumns: string[] = [
    'matricula',
    'nombre',
    'apellidos',
    'email',
    'fecha_nacimiento',
    'curp',
    'rfc',
    'edad',
    'telefono',
    'ocupacion',
    'editar',
    'eliminar',
  ];

  ngOnInit(): void {
    this.rol = (this.authService.getUserRole() || '').toLowerCase();
    this.name_user = this.authService.getUserCompleteName() || '';
    this.currentUserId = Number(this.authService.getUserId()) || null;

    this.dataSource.filterPredicate = (data: AlumnoFila, filter: string) => {
      const termino = filter.trim().toLowerCase();
      const nombre = (data.user?.first_name || '').toLowerCase();
      const apellidos = (data.user?.last_name || '').toLowerCase();
      return nombre.includes(termino) || apellidos.includes(termino);
    };

    this.cargarAlumnos();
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

  cargarAlumnos(): void {
    this.cargando = true;
    const serviceAny = this.alumnosService as unknown as {
      obtenerListaAlumnos: () => Observable<AlumnoFila[]>;
    };

    serviceAny.obtenerListaAlumnos().subscribe({
      next: (res: AlumnoFila[]) => {
        this.dataSource.data = Array.isArray(res) ? res : [];
        this.cargando = false;
        setTimeout(() => this.vincularTabla());
      },
      error: (err: unknown) => {
        console.error('Error al cargar alumnos:', err);
        this.cargando = false;
        this.mostrarAviso('Error al cargar la lista de alumnos');
      },
    });
  }

  goEditar(idAlumno: number, _idUsuario?: number): void {
    if (this.rol !== 'administrador') {
      this.mostrarAviso('No tienes permisos para editar alumnos');
      return;
    }
    this.router.navigate(['/registro-usuarios/alumno', idAlumno]);
  }

  delete(idAlumno: number, idUsuario?: number): void {
    if (this.rol !== 'administrador') {
      this.mostrarAviso('No tienes permisos para eliminar alumnos');
      return;
    }

    if (idUsuario && idUsuario === this.currentUserId) {
      this.mostrarAviso('No puedes eliminar tu propia cuenta activa');
      return;
    }

    const alumno = this.dataSource.data.find((a) => a.id === idAlumno);
    const nombreCompleto = `${alumno?.user?.first_name ?? ''} ${alumno?.user?.last_name ?? ''}`.trim();
    const mensaje = `¿Eliminar al alumno "${nombreCompleto || idAlumno}"?`;

    if (this.confirmarEliminarTpl) {
      const ref = this.snackBar.openFromTemplate(this.confirmarEliminarTpl, {
        duration: 8000,
        horizontalPosition: 'end',
        verticalPosition: 'top',
        data: {
          mensaje,
          onConfirm: () => {
            ref.dismiss();
            this.ejecutarEliminacionAlumno(idAlumno);
          },
          onCancel: () => ref.dismiss(),
        },
      });
    }
  }

  private ejecutarEliminacionAlumno(idAlumno: number): void {
    const serviceAny = this.alumnosService as unknown as {
      eliminarAlumno: (id: number) => Observable<unknown>;
    };

    serviceAny.eliminarAlumno(idAlumno).subscribe({
      next: () => {
        this.dataSource.data = this.dataSource.data.filter((a) => a.id !== idAlumno);
        this.mostrarAviso('Alumno eliminado correctamente');
      },
      error: (err: unknown) => {
        console.error('Error al eliminar alumno:', err);
        const httpErr = err as { error?: { detail?: string; message?: string } };
        this.mostrarAviso(
          httpErr?.error?.detail || httpErr?.error?.message || 'Error al eliminar el alumno'
        );
      },
    });
  }
}
