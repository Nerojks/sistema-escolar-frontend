import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth-service';

const ROLES_VALIDOS = ['administrador', 'maestro', 'alumno'];

export const editarUsuarioGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const rol = (route.paramMap.get('rol') ?? '').toLowerCase();
  const id = Number(route.paramMap.get('id'));
  const rolUsuario = (authService.getUserRole() ?? '').toLowerCase();

  if (!ROLES_VALIDOS.includes(rol) || !Number.isInteger(id) || id <= 0) {
    return router.createUrlTree(['/home']);
  }

  return rolUsuario === 'administrador'
    ? true
    : router.createUrlTree(['/home']);
};
