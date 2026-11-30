import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NavbarComponent } from './core/layout/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NavbarComponent, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-[#F7F6F2] text-[#111315]">
      <app-navbar />
      <div class="flex min-h-screen flex-col lg:pl-[264px]">
        <div class="flex-1">
          <router-outlet />
        </div>
        <footer class="border-t border-[#E2E0D8] bg-[#F2EFE9]/60 px-5 py-4 text-xs text-[#7A7E85] sm:px-8 lg:px-10">
          <div class="mx-auto flex max-w-[1520px] flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <span>
              <strong class="font-semibold text-[#111315]">Valuriq</strong> · Auditoría matemática independiente de hipotecas en España (LCCI 5/2019).
            </span>
            <span class="font-mono text-[11px]">
              Aritmética estricta Decimal · 19 regímenes fiscales CCAA
            </span>
          </div>
        </footer>
      </div>
    </div>
  `
})
export class AppComponent {}
