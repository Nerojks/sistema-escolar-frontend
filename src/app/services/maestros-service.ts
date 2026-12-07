import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth-service';
import { ErrorsService } from './tools/errors-service';
import { ValidatorService } from './tools/validator-service';
import { ErroresFormulario, MaestroApi, RegistroMaestro } from '../interfaces/usuarios.interfaces';

@Injectable({
  providedIn: 'root',
})
export class MaestrosService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private validatorService = inject(ValidatorService);
  private errorService = inject(ErrorsService);

  public listaMaestros: MaestroApi[] = [];

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getSessionToken();
    return token
      ? new HttpHeaders({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` })
      : new HttpHeaders({ 'Content-Type': 'application/json' });
  }

  public esquemaMaestro(): RegistroMaestro {
    return {
      rol: '',
      id_trabajador: '',
      first_name: '',
      last_name: '',
      email: '',
      password: '',
      confirmar_password: '',
      fecha_nacimiento: null,
      telefono: '',
      rfc: '',
      cubiculo: '',
      area_investigacion: '',
      materias_array: [],
    };
  }

  public validarMaestro(data: any, editar: boolean): ErroresFormulario {
    const error: ErroresFormulario = {};

    if (!this.validatorService.required(data['id_trabajador'])) {
      error['id_trabajador'] = this.errorService.required;
    }

    if (!this.validatorService.required(data['first_name'])) {
      error['first_name'] = this.errorService.required;
    }

    if (!this.validatorService.required(data['last_name'])) {
      error['last_name'] = this.errorService.required;
    }

    if (!this.validatorService.required(data['email'])) {
      error['email'] = this.errorService.required;
    } else if (!this.validatorService.max(data['email'], 40)) {
      error['email'] = this.errorService.max(40);
    } else if (!this.validatorService.email(data['email'])) {
      error['email'] = this.errorService.email;
    }

    if (!editar) {
      if (!this.validatorService.required(data['password'])) {
        error['password'] = this.errorService.required;
      }

      if (!this.validatorService.required(data['confirmar_password'])) {
        error['confirmar_password'] = this.errorService.required;
      } else if (data['password'] !== data['confirmar_password']) {
        error['confirmar_password'] = 'Las contraseñas no coinciden';
      }
    }

    if (!this.validatorService.required(data['fecha_nacimiento'])) {
      error['fecha_nacimiento'] = this.errorService.required;
    }

    if (!this.validatorService.required(data['rfc'])) {
      error['rfc'] = this.errorService.required;
    } else if (!this.validatorService.min(data['rfc'], 12)) {
      error['rfc'] = this.errorService.min(12);
    } else if (!this.validatorService.max(data['rfc'], 13)) {
      error['rfc'] = this.errorService.max(13);
    }

    if (!this.validatorService.required(data['telefono'])) {
      error['telefono'] = this.errorService.required;
    }

    if (!this.validatorService.required(data['cubiculo'])) {
      error['cubiculo'] = this.errorService.required;
    }

    if (!this.validatorService.required(data['area_investigacion'])) {
      error['area_investigacion'] = this.errorService.required;
    }

    const materias = data['materias_array'] ?? data['materias_json'];
    if (!Array.isArray(materias) || materias.length === 0) {
      error['materias_array'] = 'Debes seleccionar materias para poder registrarte';
    }

    return error;
  }

  public registrarMaestro(data: any): Observable<unknown> {
    return this.http.post<unknown>(`${environment.url_api}/maestros/`, data, {
      headers: this.getAuthHeaders(),
    });
  }

  public obtenerListaMaestros(): Observable<MaestroApi[]> {
    return this.http.get<MaestroApi[]>(`${environment.url_api}/lista-maestros/`, {
      headers: this.getAuthHeaders(),
    });
  }

  public obtenerMaestroPorId(id: number): Observable<MaestroApi> {
    return this.http.get<MaestroApi>(`${environment.url_api}/maestros/`, {
      headers: this.getAuthHeaders(),
      params: { id: String(id) },
    });
  }

  public editarMaestro(data: any): Observable<unknown> {
    const materiasRaw = data?.materias_array ?? data?.materias_json ?? [];
    let materiasArray: string[] = [];

    if (Array.isArray(materiasRaw)) {
      materiasArray = materiasRaw;
    } else if (typeof materiasRaw === 'string' && materiasRaw.trim() !== '') {
      try {
        const parsed = JSON.parse(materiasRaw);
        materiasArray = Array.isArray(parsed) ? parsed : [];
      } catch {
        materiasArray = [];
      }
    }

    const payload = {
      ...data,
      materias_array: materiasArray,
    };

    return this.http.put<unknown>(`${environment.url_api}/maestros/`, payload, {
      headers: this.getAuthHeaders(),
    });
  }

  public eliminarMaestro(id: number): Observable<unknown> {
    return this.http.delete<unknown>(`${environment.url_api}/maestros/`, {
      headers: this.getAuthHeaders(),
      params: { id: String(id) },
    });
  }

  public obtenerUsuarios(onSuccess?: (data: MaestroApi[]) => void, onError?: (err: unknown) => void): void {
    this.http.get<MaestroApi[]>(`${environment.url_api}/lista-maestros/`, {
      headers: this.getAuthHeaders(),
    }).pipe(
      tap((res) => {
        this.listaMaestros = Array.isArray(res) ? res : [];
      })
    ).subscribe({
      next: (res) => {
        if (onSuccess) {
          onSuccess(this.listaMaestros);
        }
      },
      error: (err) => {
        console.error('Error al obtener maestros:', err);
        if (onError) {
          onError(err);
        }
      }
    });
  }
}
