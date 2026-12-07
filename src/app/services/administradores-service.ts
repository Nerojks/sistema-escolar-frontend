import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ErrorsService } from './tools/errors-service';
import { ValidatorService } from './tools/validator-service';
import { AdministradorApi, DatosAdministrador, ErroresFormulario } from '../interfaces/usuarios.interfaces';
import { AuthService } from './auth-service';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdministradoresService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private validatorService = inject(ValidatorService);
  private errorService = inject(ErrorsService);

  public listaAdmins: AdministradorApi[] = [];

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getSessionToken();
    return token
      ? new HttpHeaders({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` })
      : new HttpHeaders({ 'Content-Type': 'application/json' });
  }

  public esquemaAdmin(): DatosAdministrador {
    return {
      rol: '',
      clave_admin: '',
      first_name: '',
      last_name: '',
      email: '',
      password: '',
      confirmar_password: '',
      telefono: '',
      rfc: '',
      edad: 0,
      ocupacion: ''
    };
  }

  public validarAdmin(data: DatosAdministrador, editar: boolean): ErroresFormulario {
    const error: ErroresFormulario = {};

    if (!this.validatorService.required(data["clave_admin"])) {
      error["clave_admin"] = this.errorService.required;
    }

    if (!this.validatorService.required(data["first_name"])) {
      error["first_name"] = this.errorService.required;
    }

    if (!this.validatorService.required(data["last_name"])) {
      error["last_name"] = this.errorService.required;
    }

    if (!this.validatorService.required(data["email"])) {
      error["email"] = this.errorService.required;
    } else if (!this.validatorService.max(data["email"], 40)) {
      error["email"] = this.errorService.max(40);
    } else if (!this.validatorService.email(data['email'])) {
      error['email'] = this.errorService.email;
    }

    if (!editar) {
      if (!this.validatorService.required(data["password"])) {
        error["password"] = this.errorService.required;
      }

      if (!this.validatorService.required(data["confirmar_password"])) {
        error["confirmar_password"] = this.errorService.required;
      }
    }

    if (!this.validatorService.required(data["rfc"])) {
      error["rfc"] = this.errorService.required;
    } else if (!this.validatorService.min(data["rfc"], 12)) {
      error["rfc"] = this.errorService.min(12);
    } else if (!this.validatorService.max(data["rfc"], 13)) {
      error["rfc"] = this.errorService.max(13);
    }

    if (!this.validatorService.required(data["edad"])) {
      error["edad"] = this.errorService.required;
    } else if (!this.validatorService.numeric(data["edad"])) {
      error["edad"] = "El formato es solo números";
    } else if (data["edad"] < 18) {
      error["edad"] = "La edad debe ser mayor o igual a 18";
    }

    if (!this.validatorService.required(data["telefono"])) {
      error["telefono"] = this.errorService.required;
    }

    if (!this.validatorService.required(data["ocupacion"])) {
      error["ocupacion"] = this.errorService.required;
    }

    return error;
  }

  public registrarAdmin(data: DatosAdministrador): Observable<unknown> {
    return this.http.post<unknown>(`${environment.url_api}/admin/`, data, {
      headers: this.getAuthHeaders(),
    });
  }

  public obtenerListaAdmins(): Observable<AdministradorApi[]> {
    return this.http.get<AdministradorApi[]>(`${environment.url_api}/lista-admins/`, {
      headers: this.getAuthHeaders(),
    });
  }

  public obtenerAdminPorId(id: number): Observable<AdministradorApi> {
    return this.http.get<AdministradorApi>(`${environment.url_api}/admin/`, {
      headers: this.getAuthHeaders(),
      params: { id: String(id) },
    });
  }

  public editarAdmin(data: Partial<DatosAdministrador> & { id: number }): Observable<unknown> {
    return this.http.put<unknown>(`${environment.url_api}/admin/`, data, {
      headers: this.getAuthHeaders(),
    });
  }

  public desactivarAdmin(id: number, isActive = false): Observable<unknown> {
    return this.http.patch<unknown>(
      `${environment.url_api}/admin/`,
      { id, is_active: isActive },
      { headers: this.getAuthHeaders() }
    );
  }

  public obtenerUsuarios(onSuccess?: (data: AdministradorApi[]) => void, onError?: (err: unknown) => void): void {
    this.http.get<AdministradorApi[]>(`${environment.url_api}/lista-admins/`, {
      headers: this.getAuthHeaders(),
    }).pipe(
      tap((res) => {
        this.listaAdmins = Array.isArray(res) ? res : [];
      })
    ).subscribe({
      next: (res) => {
        if (onSuccess) {
          onSuccess(this.listaAdmins);
        }
      },
      error: (err) => {
        console.error('Error al obtener administradores:', err);
        if (onError) {
          onError(err);
        }
      }
    });
  }
}
