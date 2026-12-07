import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { AuthService } from '../../services/auth-service';
import { AdministradoresService } from '../../services/administradores-service';
import { MaestrosService } from '../../services/maestros-service';
import { AlumnosService } from '../../services/alumnos-service';
import { Location } from '@angular/common';
import { RegistroAdmin } from '../../partials/registro-admin/registro-admin';
import { RegistroAlumnos } from '../../partials/registro-alumnos/registro-alumnos';
import { RegistroMaestros } from '../../partials/registro-maestros/registro-maestros';

@Component({
  selector: 'app-registro-usuarios-screen',
  imports: [
    ...SHARED_IMPORTS,
    RegistroAdmin,
    RegistroAlumnos,
    RegistroMaestros,
  ],
  templateUrl: './registro-usuarios-screen.html',
  styleUrl: './registro-usuarios-screen.scss',
})
export class RegistroUsuariosScreen implements OnInit {
  public authService: AuthService = inject(AuthService);
  private location = inject(Location);
  private route = inject(ActivatedRoute);
  private administradoresService = inject(AdministradoresService);
  private maestrosService = inject(MaestrosService);
  private alumnosService = inject(AlumnosService);

  public editar: boolean = false;
  public user: any = {};

  // Banderas para el tipo de usuario
  public isAdmin: boolean = false;
  public isAlumno: boolean = false;
  public isMaestro: boolean = false;

  public tipo_user: string = '';
  public tipo: string = 'registro-usuarios';
  public rol: string = '';

  constructor() {}

  ngOnInit(): void {
    const rolParam = this.route.snapshot.paramMap.get('rol') || '';
    const idParam = this.route.snapshot.paramMap.get('id');

    if (rolParam) {
      this.activarTipoUsuario(rolParam);
    }

    if (idParam) {
      this.editar = true;
      const idNum = Number(idParam);
      this.cargarUsuarioParaEditar(this.rol || rolParam, idNum);
    }
  }

  private activarTipoUsuario(rol: string): void {
    const normalizado = rol.toLowerCase();
    if (normalizado === 'administrador' || normalizado === 'admin') {
      this.isAdmin = true;
      this.isAlumno = false;
      this.isMaestro = false;
      this.tipo_user = 'administrador';
      this.rol = 'administrador';
    } else if (normalizado === 'alumno') {
      this.isAdmin = false;
      this.isAlumno = true;
      this.isMaestro = false;
      this.tipo_user = 'alumno';
      this.rol = 'alumno';
    } else if (normalizado === 'maestro') {
      this.isAdmin = false;
      this.isAlumno = false;
      this.isMaestro = true;
      this.tipo_user = 'maestro';
      this.rol = 'maestro';
    }
    this.user = { ...this.user, tipo_usuario: this.rol };
  }

  private cargarUsuarioParaEditar(rol: string, id: number): void {
    const normalizado = rol.toLowerCase();
    if (normalizado === 'administrador' || normalizado === 'admin') {
      this.administradoresService.obtenerAdminPorId(id).subscribe({
        next: (data) => {
          this.user = data;
        },
        error: (err) => {
          console.error('Error al cargar administrador para editar:', err);
        },
      });
    } else if (normalizado === 'maestro') {
      this.maestrosService.obtenerMaestroPorId(id).subscribe({
        next: (data) => {
          this.user = data;
        },
        error: (err) => {
          console.error('Error al cargar maestro para editar:', err);
        },
      });
    } else if (normalizado === 'alumno') {
      this.alumnosService.obtenerAlumnoPorId(id).subscribe({
        next: (data) => {
          this.user = data;
        },
        error: (err) => {
          console.error('Error al cargar alumno para editar:', err);
        },
      });
    }
  }

  public goBack() {
    this.location.back();
  }

  public radioChange(event: any) {
    this.activarTipoUsuario(event.value);
  }
}
