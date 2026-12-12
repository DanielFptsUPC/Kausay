import { MAT_ICON_DEFAULT_OPTIONS } from '@angular/material/icon';

// Íconos de Material en trazo (outlined), alojados con la página: no se piden a ningún servidor externo.
export const iconProviders = [{ provide: MAT_ICON_DEFAULT_OPTIONS, useValue: { fontSet: 'material-icons-outlined' } }];
