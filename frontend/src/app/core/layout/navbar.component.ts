import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { MortgageType } from '../models/mortgage.models';
import { ValuriqWorkspaceService } from '../services/valuriq-workspace.service';
import { formatEurEs, formatPctEs } from '../utils/decimal-format';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeMobileMenu()'
  },
  template: `
    <!-- Topbar Compacta Solo Móvil / Tablet (<lg) -->
    <header class="sticky top-0 z-40 flex items-center justify-between border-b border-[#E2E0D8] bg-white px-4 py-3 lg:hidden">
      <a
        routerLink="/"
        (click)="closeMobileMenu()"
        class="flex items-center gap-2.5 focus:outline-none"
      >
        <svg class="h-8 w-8 shrink-0" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#111315" />
          <path d="M9.5 10.5H14L18 22L22 10.5H26.5L20 26.5H16L9.5 10.5Z" fill="#F7F6F2" />
          <rect x="24" y="23" width="5" height="3.5" rx="1" fill="#0F3D2E" stroke="#10B981" stroke-width="0.9" />
        </svg>
        <div>
          <span class="font-editorial text-xl font-semibold tracking-tight text-[#111315]">
            Valuriq
          </span>
          <span class="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7E85]">
            Auditoría Hipotecaria
          </span>
        </div>
      </a>

      <div class="flex items-center gap-2">
        <a
          routerLink="/auditor"
          class="inline-flex items-center gap-1 rounded-lg bg-[#0F3D2E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#164E3B]"
        >
          <span>Auditar</span>
        </a>
        <button
          type="button"
          (click)="toggleMobileMenu()"
          [attr.aria-expanded]="mobileMenuOpen()"
          aria-controls="mobile-nav-drawer"
          aria-label="Abrir menú de navegación"
          class="inline-flex items-center justify-center rounded-lg border border-[#E2E0D8] bg-[#F7F6F2] p-2 text-[#111315]"
        >
          @if (mobileMenuOpen()) {
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          } @else {
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          }
        </button>
      </div>
    </header>

    <!-- Backdrop Móvil -->
    @if (mobileMenuOpen()) {
      <div
        class="fixed inset-0 z-40 bg-[#111315]/50 backdrop-blur-[1px] lg:hidden"
        (click)="closeMobileMenu()"
        aria-hidden="true"
      ></div>
    }

    <!-- Sidebar Fijo Escritorio (lg+) y Drawer Deslizable Móvil (<lg) -->
    <aside
      id="mobile-nav-drawer"
      [attr.aria-label]="'Navegación principal de Valuriq'"
      [class]="
        mobileMenuOpen()
          ? 'fixed inset-y-0 left-0 z-50 flex h-[100svh] w-[272px] translate-x-0 flex-col justify-between border-r border-[#E2E0D8] bg-white transition-transform duration-200 lg:w-[264px]'
          : 'fixed inset-y-0 left-0 z-50 flex h-[100svh] w-[272px] -translate-x-full flex-col justify-between border-r border-[#E2E0D8] bg-white transition-transform duration-200 lg:w-[264px] lg:translate-x-0'
      "
    >
      <div class="flex flex-1 flex-col overflow-y-auto px-4 py-5 scroller">
        <!-- Cabecera Editorial de Marca -->
        <div class="flex items-center justify-between border-b border-[#E2E0D8] pb-4">
          <a
            routerLink="/"
            (click)="closeMobileMenu()"
            class="group flex items-center gap-3 focus:outline-none"
          >
            <svg class="h-9 w-9 shrink-0 transition-transform group-hover:scale-[1.03]" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <rect width="36" height="36" rx="8" fill="#111315" />
              <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="7.25" stroke="#26292E" stroke-width="1.5" />
              <path d="M9.5 10.5H14L18 22L22 10.5H26.5L20 26.5H16L9.5 10.5Z" fill="#F7F6F2" />
              <rect x="24" y="23" width="5" height="3.5" rx="1" fill="#0F3D2E" stroke="#10B981" stroke-width="0.9" />
            </svg>
            <div>
              <span class="block font-editorial text-[22px] font-semibold leading-none tracking-tight text-[#111315]">
                Valuriq
              </span>
              <span class="mt-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7E85]">
                Auditoría Hipotecaria · LCCI
              </span>
            </div>
          </a>

          <button
            type="button"
            (click)="closeMobileMenu()"
            aria-label="Cerrar menú"
            class="rounded-md p-1 text-[#7A7E85] hover:bg-[#F2EFE9] hover:text-[#111315] lg:hidden"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Navegación Numerada -->
        <div class="mt-5">
          <p class="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7E85]">
            Módulos de Análisis
          </p>

          <nav class="mt-2.5 space-y-1">
            <a
              routerLink="/"
              [routerLinkActiveOptions]="{ exact: true }"
              routerLinkActive="border-l-2 border-[#0F3D2E] bg-[#F2EFE9] font-semibold text-[#111315]"
              (click)="closeMobileMenu()"
              class="group flex items-center justify-between rounded-r-lg border-l-2 border-transparent px-3 py-2.5 text-[13px] font-medium text-[#4A4E54] transition hover:bg-[#F7F6F2] hover:text-[#111315]"
            >
              <span class="flex items-center gap-2.5">
                <span class="font-mono text-[11px] font-semibold text-[#0F3D2E]">00</span>
                <span>Resumen</span>
              </span>
            </a>

            <a
              routerLink="/gastos-compra"
              routerLinkActive="border-l-2 border-[#0F3D2E] bg-[#F2EFE9] font-semibold text-[#111315]"
              (click)="closeMobileMenu()"
              class="group flex items-center justify-between rounded-r-lg border-l-2 border-transparent px-3 py-2.5 text-[13px] font-medium text-[#4A4E54] transition hover:bg-[#F7F6F2] hover:text-[#111315]"
            >
              <span class="flex items-center gap-2.5">
                <span class="font-mono text-[11px] font-semibold text-[#0F3D2E]">01</span>
                <span>Gastos Día 1</span>
              </span>
              <span class="text-[10px] text-[#7A7E85]">CCAA</span>
            </a>

            <a
              routerLink="/auditor"
              routerLinkActive="border-l-2 border-[#0F3D2E] bg-[#F2EFE9] font-semibold text-[#111315]"
              (click)="closeMobileMenu()"
              class="group flex items-center justify-between rounded-r-lg border-l-2 border-transparent px-3 py-2.5 text-[13px] font-medium text-[#4A4E54] transition hover:bg-[#F7F6F2] hover:text-[#111315]"
            >
              <span class="flex items-center gap-2.5">
                <span class="font-mono text-[11px] font-semibold text-[#0F3D2E]">02</span>
                <span>Auditor TAE Real</span>
              </span>
              <span class="font-mono text-[10px] text-[#7A7E85]">2^N</span>
            </a>

            <a
              routerLink="/comparar"
              routerLinkActive="border-l-2 border-[#0F3D2E] bg-[#F2EFE9] font-semibold text-[#111315]"
              (click)="closeMobileMenu()"
              class="group flex items-center justify-between rounded-r-lg border-l-2 border-transparent px-3 py-2.5 text-[13px] font-medium text-[#4A4E54] transition hover:bg-[#F7F6F2] hover:text-[#111315]"
            >
              <span class="flex items-center gap-2.5">
                <span class="font-mono text-[11px] font-semibold text-[#0F3D2E]">03</span>
                <span>Batalla de Bancos</span>
              </span>
              <span class="text-[10px] text-[#7A7E85]">3x</span>
            </a>

            <a
              routerLink="/amortizacion"
              routerLinkActive="border-l-2 border-[#0F3D2E] bg-[#F2EFE9] font-semibold text-[#111315]"
              (click)="closeMobileMenu()"
              class="group flex items-center justify-between rounded-r-lg border-l-2 border-transparent px-3 py-2.5 text-[13px] font-medium text-[#4A4E54] transition hover:bg-[#F7F6F2] hover:text-[#111315]"
            >
              <span class="flex items-center gap-2.5">
                <span class="font-mono text-[11px] font-semibold text-[#0F3D2E]">04</span>
                <span>Amortización</span>
              </span>
              <span class="text-[10px] text-[#7A7E85]">LCCI</span>
            </a>
          </nav>
        </div>

        <!-- Tarjeta de Contexto Activo Conectada al Workspace -->
        <div class="mt-6 rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3.5">
          <div class="flex items-center justify-between">
            <span class="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4A4E54]">
              <span class="h-1.5 w-1.5 rounded-full bg-[#047857]"></span>
              Sesión Activa
            </span>
            <span class="rounded border border-[#E2E0D8] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#111315]">
              {{ modalityLabel() }}
            </span>
          </div>

          <div class="mt-2.5 space-y-1.5 text-xs">
            <div class="flex items-baseline justify-between">
              <span class="text-[#7A7E85]">Capital</span>
              <span class="font-mono font-bold tabular-nums text-[#111315]">
                {{ fmtEur(workspace.activeOffer().principal_eur) }}
              </span>
            </div>
            <div class="flex items-baseline justify-between">
              <span class="text-[#7A7E85]">Plazo · TIN Base</span>
              <span class="font-mono font-semibold tabular-nums text-[#111315]">
                {{ termYears() }}a · {{ fmtPct(workspace.activeOffer().base_tin_pct) }}
              </span>
            </div>

            @if (workspace.lastAuditResult(); as lastAudit) {
              <div class="flex items-baseline justify-between border-t border-[#E2E0D8] pt-1.5">
                <span class="text-[#4A4E54]">TAE Real Óptima</span>
                <span class="font-mono font-bold tabular-nums text-[#047857]">
                  {{ fmtPct(lastAudit.scenario_c_optimal.tae_real_pct) }}
                </span>
              </div>
            }

            @if (workspace.lastDayOneResult(); as dayOne) {
              <div class="flex items-baseline justify-between">
                <span class="text-[#7A7E85]">CCAA fiscal</span>
                <span class="truncate pl-2 font-medium text-[#111315]">
                  {{ dayOne.region.name }}
                </span>
              </div>
            }
          </div>

          @if (!isOnAuditorRoute()) {
            <a
              routerLink="/auditor"
              (click)="closeMobileMenu()"
              class="mt-3 flex w-full items-center justify-center rounded-lg bg-[#0F3D2E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#164E3B]"
            >
              Ir al Auditor →
            </a>
          }
        </div>
      </div>

      <!-- Pie Técnico de Rigor -->
      <div class="border-t border-[#E2E0D8] bg-[#F7F6F2]/70 px-4 py-3.5">
        <div class="font-mono text-[10px] font-medium text-[#4A4E54]">
          Motor Decimal · ROUND_HALF_UP
        </div>
        <div class="mt-0.5 text-[10px] text-[#7A7E85]">
          0 coma flotante · Normativa Ley 5/2019
        </div>
      </div>
    </aside>
  `
})
export class NavbarComponent {
  readonly workspace = inject(ValuriqWorkspaceService);
  private readonly router = inject(Router);

  readonly mobileMenuOpen = signal<boolean>(false);

  readonly termYears = computed<number>(() =>
    Math.max(1, Math.round(this.workspace.activeOffer().term_months / 12))
  );

  readonly modalityLabel = computed<string>(() => {
    const type: MortgageType = this.workspace.activeOffer().mortgage_type;
    if (type === 'FIXED') return 'Fija';
    if (type === 'MIXED') return 'Mixta';
    return 'Variable';
  });

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  isOnAuditorRoute(): boolean {
    return this.router.url.startsWith('/auditor');
  }

  fmtEur(value: string | number | null | undefined): string {
    return formatEurEs(value);
  }

  fmtPct(value: string | number | null | undefined): string {
    return formatPctEs(value, 2);
  }
}
