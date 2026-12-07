import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EstadisticasApi } from '../interfaces/usuarios.interfaces';

@Injectable({
  providedIn: 'root',
})
export class GraficasService {
  private http = inject(HttpClient);

  public obtenerEstadisticas(): Observable<EstadisticasApi> {
    return this.http.get<EstadisticasApi>(`${environment.url_api}/estadisticas/`);
  }
}
