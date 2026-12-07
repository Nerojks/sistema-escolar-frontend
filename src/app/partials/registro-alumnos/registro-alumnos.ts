import { Component, inject, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { Location } from '@angular/common';
import { provideNativeDateAdapter } from '@angular/material/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { ErroresFormulario, RegistroAlumno } from '../../interfaces/usuarios.interfaces';

@Component({
  selector: 'app-registro-alumnos',
  imports: [...SHARED_IMPORTS],
  providers: [provideNativeDateAdapter()],
  templateUrl: './registro-alumnos.html',
  styleUrl: './registro-alumnos.scss',
})
export class RegistroAlumnos implements OnInit, OnChanges {
  @Input() rol: string = '';
  @Input() datos_user: any = {};
  @Input() editar: boolean = false;

  private location = inject(Location);
  private alumnosService = inject(AlumnosService);
  private notificationService = inject(NotificationService);

  public alumno: RegistroAlumno & { id?: number } = this.alumnosService.esquemaAlumno();
  public errors: ErroresFormulario = {};
  public idUser: number = 0;

  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';
  public maxDate: Date = new Date();

  ngOnInit(): void {
    this.alumno = this.alumnosService.esquemaAlumno();
    this.alumno.rol = this.rol || 'alumno';
    this.poblarDatosEdicion();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['datos_user'] || changes['editar'] || changes['rol']) {
      this.poblarDatosEdicion();
    }
  }

  private poblarDatosEdicion(): void {
    this.alumno.rol = this.rol || 'alumno';
    const raw = this.datos_user;
    if (raw && (raw.id || raw.matricula || raw.user)) {
      this.editar = true;
      this.alumno.id = raw.id;
      this.idUser = raw.user?.id ?? raw.id ?? 0;
      this.alumno.matricula = raw.matricula ?? '';
      this.alumno.first_name = raw.user?.first_name ?? raw.first_name ?? '';
      this.alumno.last_name = raw.user?.last_name ?? raw.last_name ?? '';
      this.alumno.email = raw.user?.email ?? raw.email ?? '';
      this.alumno.curp = raw.curp ?? '';
      this.alumno.rfc = raw.rfc ?? '';
      this.alumno.edad = raw.edad ?? null;
      this.alumno.telefono = raw.telefono ?? '';
      this.alumno.ocupacion = raw.ocupacion ?? '';

      if (raw.fecha_nacimiento) {
        if (raw.fecha_nacimiento instanceof Date) {
          this.alumno.fecha_nacimiento = raw.fecha_nacimiento;
        } else {
          const partes = String(raw.fecha_nacimiento).split('T')[0].split('-');
          this.alumno.fecha_nacimiento =
            partes.length === 3
              ? new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]))
              : new Date(raw.fecha_nacimiento);
        }
      }
    }
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.hide_1 ? 'password' : 'text';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.hide_2 ? 'password' : 'text';
    this.hide_2 = !this.hide_2;
  }

  public changeFecha(event: any): void {
    if (event?.value) {
      const fecha = event.value instanceof Date ? event.value : new Date(event.value);
      if (!isNaN(fecha.getTime())) {
        this.alumno.fecha_nacimiento = fecha;
      }
    }
  }

  public registrar(): void {
    this.errors = {};
    this.errors = this.alumnosService.validarAlumno(this.alumno, this.editar);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    if (this.alumno.password !== this.alumno.confirmar_password) {
      this.errors['confirmar_password'] = 'Las contraseñas no coinciden';
      this.notificationService.error('Las contraseñas no coinciden');
      this.alumno.password = '';
      this.alumno.confirmar_password = '';
      return;
    }

    const fechaRaw = this.alumno.fecha_nacimiento;
    const fechaFormateada =
      fechaRaw instanceof Date
        ? this.formatearFecha(fechaRaw)
        : String(fechaRaw || '').split('T')[0];

    const data = {
      ...this.alumno,
      rol: this.rol || 'alumno',
      fecha_nacimiento: fechaFormateada,
    };

    this.alumnosService.registrarAlumno(data).subscribe({
      next: () => {
        this.notificationService.success('Alumno registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.notificationService.error(mensajeError(error, 'Error al registrar el alumno'));
      },
    });
  }

  public actualizar(): void {
    this.errors = {};
    this.errors = this.alumnosService.validarAlumno(this.alumno, true);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    const fechaRaw = this.alumno.fecha_nacimiento;
    const fechaFormateada =
      fechaRaw instanceof Date
        ? this.formatearFecha(fechaRaw)
        : String(fechaRaw || '').split('T')[0];

    const payload = {
      id: Number(this.alumno.id ?? this.datos_user?.id),
      matricula: this.alumno.matricula,
      first_name: this.alumno.first_name,
      last_name: this.alumno.last_name,
      email: this.alumno.email,
      fecha_nacimiento: fechaFormateada,
      curp: this.alumno.curp,
      rfc: this.alumno.rfc,
      edad: Number(this.alumno.edad),
      telefono: this.alumno.telefono,
      ocupacion: this.alumno.ocupacion,
    };

    this.alumnosService.editarAlumno(payload).subscribe({
      next: () => {
        this.notificationService.success('Alumno actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.notificationService.error(mensajeError(error, 'Error al actualizar el alumno'));
      },
    });
  }

  public soloLetras(event: KeyboardEvent): void {
    const charCode = event.key.charCodeAt(0);

    if (
      !(charCode >= 65 && charCode <= 90) &&
      !(charCode >= 97 && charCode <= 122) &&
      charCode !== 32
    ) {
      event.preventDefault();
    }
  }

  private formatearFecha(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
