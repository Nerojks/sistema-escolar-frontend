import { Component, inject, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { AuthService } from '../../services/auth-service';
import { environment } from '../../../environments/environment';

interface Acceso {
  titulo: string;
  descripcion: string;
  icono: string;
  ruta: string;
}

interface ItemGrafica {
  etiqueta: string;
  valor: number;
}

@Component({
  selector: 'app-home-screen',
  imports: [...SHARED_IMPORTS, PageHeader],
  templateUrl: './home-screen.html',
  styleUrl: './home-screen.scss',
})
export class HomeScreen implements OnInit {
  private authService = inject(AuthService);
  private http = inject(HttpClient);

  public name_user: string = '';
  public rol: string = '';
  public accesos: Acceso[] = [];

  public cargandoEstadisticas: boolean = true;
  public errorEstadisticas: string = '';

  public totalesRol = {
    administradores: 0,
    maestros: 0,
    alumnos: 0,
  };

  public graficaUsuariosRol: ItemGrafica[] = [];
  public graficaMaterias: ItemGrafica[] = [];
  public graficaAreas: ItemGrafica[] = [];
  public graficaEdades: ItemGrafica[] = [];

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();
    this.accesos = this.obtenerAccesos();
    this.cargarEstadisticas();
  }

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getSessionToken();
    return token
      ? new HttpHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        })
      : new HttpHeaders({ 'Content-Type': 'application/json' });
  }

  public cargarEstadisticas(): void {
    this.cargandoEstadisticas = true;
    this.errorEstadisticas = '';

    this.http
      .get<Record<string, unknown>>(`${environment.url_api}/estadisticas/`, {
        headers: this.getAuthHeaders(),
      })
      .subscribe({
        next: (res) => {
          this.procesarEstadisticas(res || {});
          this.cargandoEstadisticas = false;
        },
        error: (err) => {
          console.error('Error al cargar estadísticas:', err);
          this.errorEstadisticas = 'No se pudieron cargar las estadísticas.';
          this.cargandoEstadisticas = false;
        },
      });
  }

  private procesarEstadisticas(data: Record<string, unknown>): void {
    this.graficaUsuariosRol = this.normalizarSerie(data['usuarios_por_rol'], 'Sin rol');
    this.graficaMaterias = this.normalizarSerie(data['materias_mas_impartidas'], 'Sin materia');
    this.graficaAreas = this.normalizarSerie(data['maestros_por_area'], 'Sin área');
    this.graficaEdades = this.normalizarSerie(data['alumnos_por_edad'], 'N/D');

    let admins = 0;
    let maestros = 0;
    let alumnos = 0;

    for (const item of this.graficaUsuariosRol) {
      const key = item.etiqueta.toLowerCase();
      if (key.includes('admin')) admins += item.valor;
      else if (key.includes('maestro')) maestros += item.valor;
      else if (key.includes('alumno')) alumnos += item.valor;
    }

    this.totalesRol = {
      administradores: admins,
      maestros: maestros,
      alumnos: alumnos,
    };
  }

  private normalizarSerie(fuente: unknown, etiquetaDefault: string): ItemGrafica[] {
    if (!fuente) return [];

    if (Array.isArray(fuente)) {
      return fuente
        .map((entry, idx) => {
          if (typeof entry === 'object' && entry !== null) {
            const obj = entry as Record<string, unknown>;
            const etiqueta = String(
              obj['etiqueta'] ??
                obj['label'] ??
                obj['rol'] ??
                obj['materia'] ??
                obj['area'] ??
                obj['area_investigacion'] ??
                obj['edad'] ??
                obj['rango'] ??
                `${etiquetaDefault} ${idx + 1}`
            );
            const valor = Number(
              obj['valor'] ?? obj['total'] ?? obj['cantidad'] ?? obj['count'] ?? 0
            );
            return { etiqueta, valor: isNaN(valor) ? 0 : valor };
          }
          return { etiqueta: `${etiquetaDefault} ${idx + 1}`, valor: Number(entry) || 0 };
        })
        .filter((item) => item.etiqueta.trim() !== '');
    }

    if (typeof fuente === 'object') {
      return Object.entries(fuente as Record<string, unknown>).map(([etiqueta, valor]) => ({
        etiqueta,
        valor: Number(valor) || 0,
      }));
    }

    return [];
  }

  public obtenerMaximo(items: ItemGrafica[]): number {
    if (!items.length) return 1;
    const max = Math.max(...items.map((i) => i.valor));
    return max > 0 ? max : 1;
  }

  public calcularAnchoBarra(valor: number, items: ItemGrafica[]): number {
    const max = this.obtenerMaximo(items);
    const pct = (valor / max) * 100;
    return Math.max(0, Math.min(100, Math.round(pct)));
  }

  private obtenerAccesos(): Acceso[] {
    const accesos: Acceso[] = [];

    if (this.authService.canSeeRegisterItem()) {
      accesos.push({
        titulo: 'Registro',
        descripcion: 'Da de alta administradores, maestros y alumnos.',
        icono: 'person_add',
        ruta: '/registro-usuarios',
      });
    }

    if (this.authService.canSeeAdminItems()) {
      accesos.push({
        titulo: 'Administradores',
        descripcion: 'Consulta la lista de administradores registrados.',
        icono: 'admin_panel_settings',
        ruta: '/administrador',
      });
    }

    if (this.authService.canSeeTeacherItems()) {
      accesos.push({
        titulo: 'Maestros',
        descripcion: 'Consulta la lista de maestros registrados.',
        icono: 'people',
        ruta: '/maestros',
      });
    }

    if (this.authService.canSeeStudentItems()) {
      accesos.push({
        titulo: 'Alumnos',
        descripcion: 'Consulta la lista de alumnos registrados.',
        icono: 'school',
        ruta: '/alumnos',
      });
    }

    return accesos;
  }
}
