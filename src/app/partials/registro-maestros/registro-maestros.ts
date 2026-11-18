import { Component, inject, Input, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { MaestrosService } from '../../services/maestros-service';
import { NotificationService } from '../../services/tools/notification-service';

@Component({
  selector: 'app-registro-maestros',
  imports: [...SHARED_IMPORTS],
  templateUrl: './registro-maestros.html',
  styleUrl: './registro-maestros.scss',
})
export class RegistroMaestros implements OnInit {
  @Input() rol: string = '';
  @Input() datos_user: any = {};

  private location = inject(Location);
  private maestrosService = inject(MaestrosService);
  private notificationService = inject(NotificationService);

  public maestro: any = {};
  public errors: any = {};
  public editar: boolean = false;
  public idUser: number = 0;

  // Variables para contraseñas
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  // Opciones para el select de Área de investigación
  public areas: any[] = [
    { value: '1', viewValue: 'Desarrollo Web' },
    { value: '2', viewValue: 'Programación' },
    { value: '3', viewValue: 'Bases de datos' },
    { value: '4', viewValue: 'Redes' },
    { value: '5', viewValue: 'Matemáticas' },
  ];

  // Opciones para los checkboxes de Materias
  public materias: any[] = [
    { value: '1', nombre: 'Aplicaciones Web' },
    { value: '2', nombre: 'Programación 1' },
    { value: '3', nombre: 'Bases de datos' },
    { value: '4', nombre: 'Tecnologías Web' },
    { value: '5', nombre: 'Minería de datos' },
    { value: '6', nombre: 'Desarrollo móvil' },
    { value: '7', nombre: 'Estructuras de datos' },
    { value: '8', nombre: 'Administración de redes' },
    { value: '9', nombre: 'Ingeniería de Software' },
    { value: '10', nombre: 'Administración de S.O.' },
  ];

  ngOnInit(): void {
    this.maestro = this.maestrosService.esquemaMaestro();
    this.maestro.rol = this.rol;
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.inputType_1 === 'password' ? 'text' : 'password';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.inputType_2 === 'password' ? 'text' : 'password';
    this.hide_2 = !this.hide_2;
  }

  public changeFecha(event: any): void {
    if (event.value) {
      this.maestro.fecha_nacimiento = event.value.toISOString().split('T')[0];
    }
  }

  public checkboxChange(event: any): void {
    if (event.checked) {
      this.maestro.materias_json.push(event.source.value);
    } else {
      this.maestro.materias_json.forEach((materia: any, index: number) => {
        if (materia === event.source.value) {
          this.maestro.materias_json.splice(index, 1);
        }
      });
    }
  }

  public revisarSeleccion(nombre: string): boolean {
    if (this.maestro.materias_json) {
      const busqueda = this.maestro.materias_json.find((element: any) => element === nombre);
      return busqueda !== undefined;
    }
    return false;
  }

  public registrar(): void {
    this.errors = {};
    this.errors = this.maestrosService.validarMaestro(this.maestro, this.editar);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    if (this.maestro.password !== this.maestro.confirmar_password) {
      this.errors['confirmar_password'] = 'Las contraseñas no coinciden';
      this.notificationService.error('Las contraseñas no coinciden');
      this.maestro.password = '';
      this.maestro.confirmar_password = '';
      return;
    }

    this.maestrosService.registrarMaestro(this.maestro).subscribe(
      (response) => {
        console.log('Respuesta del backend:', response);
        this.notificationService.success('Maestro registrado correctamente');
        this.regresar();
      },
      (error) => {
        console.error('Error al registrar el maestro:', error);
        this.notificationService.error('Error al registrar el maestro');
      }
    );
  }

  public actualizar(): void {}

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
