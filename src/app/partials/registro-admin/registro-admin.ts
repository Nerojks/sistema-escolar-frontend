import { Component, inject, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { Location } from '@angular/common';
import { AdministradoresService } from '../../services/administradores-service';
import { DatosAdministrador, ErroresFormulario } from '../../interfaces/usuarios.interfaces';
import { mensajeError } from '../../shared/mensaje-error';
import { NotificationService } from '../../services/tools/notification-service';

@Component({
  selector: 'app-registro-admin',
  imports: [
    ...SHARED_IMPORTS
  ],
  templateUrl: './registro-admin.html',
  styleUrl: './registro-admin.scss',
})
export class RegistroAdmin implements OnInit, OnChanges {
  @Input() rol: string = '';
  @Input() datos_user: any = {};
  @Input() editar: boolean = false;

  private location = inject(Location);
  private administradoresService = inject(AdministradoresService);
  private notificationService = inject(NotificationService);

  public admin: DatosAdministrador & { id?: number } = this.administradoresService.esquemaAdmin();
  public errors: ErroresFormulario = {};
  public idUser: number = 0;

  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  constructor() { }

  ngOnInit(): void {
    this.admin = this.administradoresService.esquemaAdmin();
    this.admin.rol = this.rol || 'administrador';
    this.poblarDatosEdicion();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['datos_user'] || changes['editar'] || changes['rol']) {
      this.poblarDatosEdicion();
    }
  }

  private poblarDatosEdicion(): void {
    this.admin.rol = this.rol || 'administrador';
    const raw = this.datos_user;
    if (raw && (raw.id || raw.clave_admin || raw.user)) {
      this.editar = true;
      this.admin.id = raw.id;
      this.idUser = raw.user?.id ?? raw.id ?? 0;
      this.admin.clave_admin = raw.clave_admin ?? '';
      this.admin.first_name = raw.user?.first_name ?? raw.first_name ?? '';
      this.admin.last_name = raw.user?.last_name ?? raw.last_name ?? '';
      this.admin.email = raw.user?.email ?? raw.email ?? '';
      this.admin.telefono = raw.telefono ?? '';
      this.admin.rfc = raw.rfc ?? '';
      this.admin.edad = raw.edad ?? 0;
      this.admin.ocupacion = raw.ocupacion ?? '';
    }
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    if (this.inputType_1 === 'password') {
      this.inputType_1 = 'text';
      this.hide_1 = true;
    } else {
      this.inputType_1 = 'password';
      this.hide_1 = false;
    }
  }

  public showPwdConfirmar(): void {
    if (this.inputType_2 === 'password') {
      this.inputType_2 = 'text';
      this.hide_2 = true;
    } else {
      this.inputType_2 = 'password';
      this.hide_2 = false;
    }
  }

  public registrar() {
    this.errors = {};
    this.errors = this.administradoresService.validarAdmin(this.admin, this.editar);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    if (this.admin.password !== this.admin.confirmar_password) {
      this.errors['confirmar_password'] = 'Las contraseñas no coinciden';
      this.notificationService.error('Las contraseñas no coinciden');
      this.admin.password = '';
      this.admin.confirmar_password = '';
      return;
    }

    this.admin.rol = this.rol || 'administrador';

    this.administradoresService.registrarAdmin(this.admin).subscribe(
      (response) => {
        console.log('Respuesta del backend:', response);
        this.notificationService.success('Administrador registrado correctamente');
        this.regresar();
      },
      (error) => {
        console.error('Error al registrar el administrador:', error);
        this.notificationService.error(mensajeError(error, 'Error al registrar el administrador'));
      }
    );
  }

  public actualizar() {
    this.errors = {};
    this.errors = this.administradoresService.validarAdmin(this.admin, true);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    const payload: Partial<DatosAdministrador> & { id: number } = {
      id: Number(this.admin.id ?? this.datos_user?.id),
      clave_admin: this.admin.clave_admin,
      first_name: this.admin.first_name,
      last_name: this.admin.last_name,
      email: this.admin.email,
      telefono: this.admin.telefono,
      rfc: this.admin.rfc,
      edad: Number(this.admin.edad),
      ocupacion: this.admin.ocupacion,
    };

    this.administradoresService.editarAdmin(payload).subscribe({
      next: (response) => {
        console.log('Administrador actualizado:', response);
        this.notificationService.success('Administrador actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        console.error('Error al actualizar administrador:', error);
        this.notificationService.error(mensajeError(error, 'Error al actualizar el administrador'));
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
}
