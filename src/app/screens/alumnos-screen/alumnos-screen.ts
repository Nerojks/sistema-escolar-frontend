import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AlumnosService } from '../../services/alumnos-service';
import { AuthService } from '../../services/auth-service';
import { AlumnoApi } from '../../interfaces/usuarios.interfaces';
import { PageHeader } from '../../partials/page-header/page-header';

@Component({
  selector: 'app-alumnos-screen',
  standalone: true,
  imports: [
    CommonModule,
    PageHeader,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './alumnos-screen.html',
  styleUrl: './alumnos-screen.scss',
})
export class AlumnosScreen implements OnInit {
  private alumnosService = inject(AlumnosService);
  private authService = inject(AuthService);
  private router = inject(Router);

  public displayedColumns: string[] = [
    'id',
    'nombre',
    'apellidos',
    'matricula',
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

  public dataSource = new MatTableDataSource<AlumnoApi>([]);
  public cargando = true;
  public name_user = '';
  public rol = '';

  private paginator!: MatPaginator;
  private sort!: MatSort;

  @ViewChild(MatPaginator) set matPaginator(mp: MatPaginator) {
    if (mp) {
      this.paginator = mp;
      this.dataSource.paginator = this.paginator;
    }
  }

  @ViewChild(MatSort) set matSort(ms: MatSort) {
    if (ms) {
      this.sort = ms;
      this.dataSource.sort = this.sort;
      this.configurarOrdenamientoYFiltro();
    }
  }

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName() || 'Administrador';
    this.rol = this.authService.getUserRole() || 'administrador';
    this.configurarOrdenamientoYFiltro();
    this.obtenerUsuarios();
  }

  private configurarOrdenamientoYFiltro(): void {
    this.dataSource.sortingDataAccessor = (item: AlumnoApi, property: string): string | number => {
      switch (property) {
        case 'id':
          return Number(item.id ?? 0);
        case 'nombre':
          return (item.user?.first_name ?? '').toLowerCase();
        case 'apellidos':
          return (item.user?.last_name ?? '').toLowerCase();
        case 'matricula':
          return String(item.matricula ?? '').toLowerCase();
        case 'email':
          return (item.user?.email ?? '').toLowerCase();
        default:
          return String((item as unknown as Record<string, unknown>)[property] ?? '').toLowerCase();
      }
    };

    this.dataSource.filterPredicate = (data: AlumnoApi, filter: string): boolean => {
      const nombre = (data.user?.first_name ?? '').toLowerCase();
      return nombre.includes(filter.trim().toLowerCase());
    };
  }

  public applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  public obtenerUsuarios(): void {
    this.cargando = true;
    this.alumnosService.obtenerListaAlumnos().subscribe({
      next: (res: AlumnoApi[]) => {
        const lista = Array.isArray(res) ? res : [];
        this.alumnosService.listaAlumnos = lista;
        this.dataSource.data = lista;
        this.cargando = false;

        if (this.paginator) {
          this.dataSource.paginator = this.paginator;
        }
        if (this.sort) {
          this.dataSource.sort = this.sort;
        }
      },
      error: (err: unknown) => {
        console.error('Error al cargar alumnos:', err);
        this.dataSource.data = [];
        this.cargando = false;
      },
    });
  }

  public goEditar(id: number, userId?: number): void {
    this.router.navigate(['/registro-usuarios', 'alumno', id], {
      queryParams: userId ? { userId } : {},
    });
  }

  public delete(id: number, userId?: number): void {
    console.log('Eliminar alumno con ID:', id, 'userId:', userId);
  }
}
