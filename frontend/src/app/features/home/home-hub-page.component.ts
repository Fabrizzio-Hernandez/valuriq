import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import {
  DEFAULT_VALURIQ_OFFER,
  ValuriqWorkspaceService
} from '../../core/services/valuriq-workspace.service';
import {
  formatDecimalEs,
  formatEurEs,
  formatPctEs
} from '../../core/utils/decimal-format';

function computeFrenchMonthlyPayment(
  principal: number,
  annualTinPct: number,
  months: number
): number {
  if (principal <= 0 || months <= 0) {
    return 0;
  }
  const monthlyRate = annualTinPct / 100 / 12;
  if (monthlyRate === 0) {
    return principal / months;
  }
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * (monthlyRate * factor)) / (factor - 1);
}

@Component({
  selector: 'app-home-hub-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto max-w-[1520px] px-5 py-8 sm:px-8 lg:px-10 lg:py-11">
      <!-- HERO EDITORIAL EN 2 COLUMNAS -->
      <section class="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        <!-- Columna Izquierda: Propuesta de Valor Editorial y CTAs Directos -->
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 border-b border-[#0F3D2E] pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
            Auditoría Hipotecaria Independiente · España
          </div>

          <h1 class="mt-4 font-editorial text-4xl font-semibold leading-[1.06] tracking-tight text-[#111315] sm:text-5xl xl:text-[54px]">
            La matemática real que tu banco no enseña en la oferta.
          </h1>

          <p class="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#4A4E54] sm:text-base">
            Los simuladores comerciales solo muestran la cuota bonificada. <strong class="font-semibold text-[#111315]">Valuriq</strong> evalúa las <span class="font-mono font-semibold text-[#111315]">2<sup>N</sup></span> combinaciones posibles de vinculaciones, destapa el interés compuesto de los seguros PUF financiados, aplica el ITP/AJD de las 19 Comunidades Autónomas y enfrenta hasta 3 ofertas bancarias cara a cara.
          </p>

          <!-- CTAs Principales -->
          <div class="mt-7 flex flex-wrap items-center gap-3">
            <a
              routerLink="/auditor"
              class="inline-flex items-center gap-2 rounded-xl bg-[#0F3D2E] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#164E3B] sm:text-sm"
            >
              <span>Auditar mi oferta hipotecaria</span>
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </a>

            <a
              routerLink="/comparar"
              class="inline-flex items-center gap-2 rounded-xl border border-[#111315] bg-white px-5 py-3 text-xs font-semibold text-[#111315] transition hover:bg-[#111315] hover:text-white sm:text-sm"
            >
              <span>Enfrentar 3 bancos</span>
            </a>

            <button
              type="button"
              (click)="launchPresetInAuditor('fija_trampa_puf')"
              class="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C] transition hover:border-[#B91C1C]"
            >
              <span>Cargar caso trampa PUF</span>
            </button>
          </div>

          <!-- Franja de Garantías Técnicas -->
          <div class="mt-9 grid grid-cols-3 divide-x divide-[#E2E0D8] border-y border-[#E2E0D8] py-4">
            <div class="pr-3">
              <div class="font-mono text-lg font-bold tabular-nums text-[#111315] sm:text-xl">19 CCAA</div>
              <div class="mt-0.5 text-[11px] text-[#7A7E85]">ITP, IVA y tipo joven</div>
            </div>
            <div class="px-3 sm:px-5">
              <div class="font-mono text-lg font-bold tabular-nums text-[#111315] sm:text-xl">2<sup>12</sup> combos</div>
              <div class="mt-0.5 text-[11px] text-[#7A7E85]">Plan óptimo por años</div>
            </div>
            <div class="pl-3 sm:pl-5">
              <div class="font-mono text-lg font-bold tabular-nums text-[#0F3D2E] sm:text-xl">Decimal</div>
              <div class="mt-0.5 text-[11px] text-[#7A7E85]">0 coma flotante · LCCI</div>
            </div>
          </div>
        </div>

        <!-- Columna Derecha: Mini-Simulador Interactivo en Vivo "Detector de Trampa PUF" -->
        <div class="lg:col-span-6">
          <div class="overflow-hidden rounded-2xl border border-[#E2E0D8] bg-white">
            <!-- Cabecera Oscura Ejecutiva -->
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#26292E] bg-[#111315] px-5 py-3.5 text-white">
              <div class="flex items-center gap-2">
                <span class="h-2 w-2 rounded-full bg-[#10B981]"></span>
                <span class="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F7F6F2]">
                  Simulador en Vivo · Trampa Seguro PUF Financiado
                </span>
              </div>
              <span class="rounded border border-[#26292E] bg-[#1D2024] px-2 py-0.5 font-mono text-[10px] text-[#C8C4BA]">
                Respuesta 0 ms
              </span>
            </div>

            <div class="space-y-5 p-5 sm:p-6">
              <!-- Controles Interactivos -->
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <!-- Capital -->
                <div class="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3.5">
                  <div class="flex items-baseline justify-between">
                    <label for="hero-principal" class="text-xs font-semibold text-[#4A4E54]">
                      Capital Hipoteca
                    </label>
                    <span class="font-mono text-sm font-bold tabular-nums text-[#111315]">
                      {{ fmtEur(principalEur()) }}
                    </span>
                  </div>
                  <input
                    id="hero-principal"
                    type="range"
                    min="100000"
                    max="500000"
                    step="10000"
                    [value]="principalEur()"
                    (input)="onPrincipalInput($event)"
                    class="mt-2.5 h-1.5 w-full cursor-pointer rounded-lg bg-[#E2E0D8]"
                  />
                  <div class="mt-1 flex justify-between font-mono text-[10px] text-[#7A7E85]">
                    <span>100k €</span>
                    <span>300k €</span>
                    <span>500k €</span>
                  </div>
                </div>

                <!-- Importe PUF -->
                <div class="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-3.5">
                  <div class="flex items-baseline justify-between">
                    <label for="hero-puf" class="text-xs font-semibold text-[#B91C1C]">
                      Seguro PUF Financiado
                    </label>
                    <span class="font-mono text-sm font-bold tabular-nums text-[#B91C1C]">
                      {{ fmtEur(pufAmountEur()) }}
                    </span>
                  </div>
                  <input
                    id="hero-puf"
                    type="range"
                    min="3000"
                    max="20000"
                    step="500"
                    [value]="pufAmountEur()"
                    (input)="onPufInput($event)"
                    class="mt-2.5 h-1.5 w-full cursor-pointer rounded-lg bg-[#FECACA]"
                  />
                  <div class="mt-1 flex justify-between font-mono text-[10px] text-[#B91C1C]/80">
                    <span>3.000 €</span>
                    <span>11.500 €</span>
                    <span>20.000 €</span>
                  </div>
                </div>

                <!-- TIN -->
                <div class="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3.5">
                  <div class="flex items-baseline justify-between">
                    <label for="hero-tin" class="text-xs font-semibold text-[#4A4E54]">
                      TIN Aplicado
                    </label>
                    <span class="font-mono text-sm font-bold tabular-nums text-[#111315]">
                      {{ fmtPct(tinPct()) }}
                    </span>
                  </div>
                  <input
                    id="hero-tin"
                    type="range"
                    min="2.0"
                    max="4.5"
                    step="0.05"
                    [value]="tinPct()"
                    (input)="onTinInput($event)"
                    class="mt-2.5 h-1.5 w-full cursor-pointer rounded-lg bg-[#E2E0D8]"
                  />
                  <div class="mt-1 flex justify-between font-mono text-[10px] text-[#7A7E85]">
                    <span>2,00 %</span>
                    <span>3,25 %</span>
                    <span>4,50 %</span>
                  </div>
                </div>

                <!-- Plazo -->
                <div class="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3.5">
                  <div class="flex items-baseline justify-between">
                    <label for="hero-term" class="text-xs font-semibold text-[#4A4E54]">
                      Plazo Hipoteca
                    </label>
                    <span class="font-mono text-sm font-bold tabular-nums text-[#111315]">
                      {{ termYears() }} años
                    </span>
                  </div>
                  <input
                    id="hero-term"
                    type="range"
                    min="15"
                    max="35"
                    step="1"
                    [value]="termYears()"
                    (input)="onTermInput($event)"
                    class="mt-2.5 h-1.5 w-full cursor-pointer rounded-lg bg-[#E2E0D8]"
                  />
                  <div class="mt-1 flex justify-between font-mono text-[10px] text-[#7A7E85]">
                    <span>15 años</span>
                    <span>25 años</span>
                    <span>35 años</span>
                  </div>
                </div>
              </div>

              <!-- KPIs Resultantes Instantáneos -->
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div class="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3.5">
                  <span class="block text-[10px] font-semibold uppercase tracking-wider text-[#7A7E85]">
                    Cuota Mensual Real
                  </span>
                  <div class="mt-1 font-mono text-lg font-bold tabular-nums text-[#111315]">
                    {{ fmtEur(pufSimulation().monthlyWithPuf) }}
                  </div>
                  <span class="mt-0.5 block font-mono text-[11px] font-semibold tabular-nums text-[#B91C1C]">
                    +{{ fmtEur(pufSimulation().monthlyDelta) }}/mes por la PUF
                  </span>
                </div>

                <div class="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5">
                  <span class="block text-[10px] font-semibold uppercase tracking-wider text-[#B91C1C]">
                    Intereses Ocultos PUF
                  </span>
                  <div class="mt-1 font-mono text-lg font-bold tabular-nums text-[#B91C1C]">
                    +{{ fmtEur(pufSimulation().hiddenPufInterest) }}
                  </div>
                  <span class="mt-0.5 block font-mono text-[11px] font-semibold tabular-nums text-[#B91C1C]">
                    +{{ fmtDecimal(pufSimulation().interestOverheadPct, 1) }} % extra sobre prima
                  </span>
                </div>

                <div class="rounded-xl border border-[#26292E] bg-[#111315] p-3.5 text-white">
                  <span class="block text-[10px] font-semibold uppercase tracking-wider text-[#C8C4BA]">
                    Coste Total Real PUF
                  </span>
                  <div class="mt-1 font-mono text-lg font-bold tabular-nums text-white">
                    {{ fmtEur(pufSimulation().totalPaidForPuf) }}
                  </div>
                  <span class="mt-0.5 block text-[11px] text-[#C8C4BA]">
                    Financiado a {{ termYears() }} años
                  </span>
                </div>
              </div>

              <button
                type="button"
                (click)="sendSimulatedCaseToAuditor()"
                class="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111315] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#0F3D2E] sm:text-sm"
              >
                <span>Auditar este caso completo en aritmética Decimal</span>
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- TIRA HORIZONTAL DE 4 MÓDULOS DE TRABAJO -->
      <section class="mt-10 overflow-hidden rounded-2xl border border-[#E2E0D8] bg-white">
        <div class="border-b border-[#E2E0D8] bg-[#F2EFE9]/70 px-5 py-3">
          <span class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4A4E54]">
            Flujo Completo de Auditoría Hipotecaria
          </span>
        </div>

        <div class="grid grid-cols-1 divide-y divide-[#E2E0D8] md:grid-cols-2 md:divide-x md:divide-y-0 xl:grid-cols-4">
          <a
            routerLink="/gastos-compra"
            class="group flex flex-col justify-between p-5 transition hover:bg-[#F7F6F2]"
          >
            <div>
              <div class="flex items-center justify-between">
                <span class="font-mono text-xs font-bold text-[#0F3D2E]">01</span>
                <span class="rounded border border-[#E2E0D8] bg-[#F7F6F2] px-2 py-0.5 text-[10px] font-semibold text-[#4A4E54]">
                  19 CCAA
                </span>
              </div>
              <h2 class="mt-3 font-editorial text-xl font-semibold text-[#111315] group-hover:text-[#0F3D2E]">
                Gastos Día 1
              </h2>
              <p class="mt-1.5 text-xs leading-relaxed text-[#4A4E54]">
                Calcula la entrada no financiada, ITP o IVA+AJD autonómico (incluida bonificación joven), notaría, registro y tasación.
              </p>
            </div>
            <div class="mt-4 text-xs font-semibold text-[#0F3D2E]">
              Calcular efectivo en cuenta →
            </div>
          </a>

          <a
            routerLink="/auditor"
            class="group flex flex-col justify-between p-5 transition hover:bg-[#F7F6F2]"
          >
            <div>
              <div class="flex items-center justify-between">
                <span class="font-mono text-xs font-bold text-[#0F3D2E]">02</span>
                <span class="rounded border border-[#BBDDD0] bg-[#F0F7F4] px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                  Motor Principal
                </span>
              </div>
              <h2 class="mt-3 font-editorial text-xl font-semibold text-[#111315] group-hover:text-[#0F3D2E]">
                Auditor TAE Real
              </h2>
              <p class="mt-1.5 text-xs leading-relaxed text-[#4A4E54]">
                Compara 2<sup>N</sup> combinaciones, detecta primas PUF financiadas, genera el plan óptimo por años y evalúa el límite 35 % BdE.
              </p>
            </div>
            <div class="mt-4 text-xs font-semibold text-[#0F3D2E]">
              Auditar vinculaciones →
            </div>
          </a>

          <a
            routerLink="/comparar"
            class="group flex flex-col justify-between p-5 transition hover:bg-[#F7F6F2]"
          >
            <div>
              <div class="flex items-center justify-between">
                <span class="font-mono text-xs font-bold text-[#0F3D2E]">03</span>
                <span class="rounded border border-[#E2E0D8] bg-[#F7F6F2] px-2 py-0.5 text-[10px] font-semibold text-[#4A4E54]">
                  Hasta 3 Bancos
                </span>
              </div>
              <h2 class="mt-3 font-editorial text-xl font-semibold text-[#111315] group-hover:text-[#0F3D2E]">
                Batalla de Bancos
              </h2>
              <p class="mt-1.5 text-xs leading-relaxed text-[#4A4E54]">
                Enfrenta Fija con PUF vs. Fija Digital vs. Mixta comparando el Escenario Óptimo de cada banco y su curva de coste año a año.
              </p>
            </div>
            <div class="mt-4 text-xs font-semibold text-[#0F3D2E]">
              Comparar ofertas cara a cara →
            </div>
          </a>

          <a
            routerLink="/amortizacion"
            class="group flex flex-col justify-between p-5 transition hover:bg-[#F7F6F2]"
          >
            <div>
              <div class="flex items-center justify-between">
                <span class="font-mono text-xs font-bold text-[#0F3D2E]">04</span>
                <span class="rounded border border-[#E2E0D8] bg-[#F7F6F2] px-2 py-0.5 text-[10px] font-semibold text-[#4A4E54]">
                  Ley 5/2019
                </span>
              </div>
              <h2 class="mt-3 font-editorial text-xl font-semibold text-[#111315] group-hover:text-[#0F3D2E]">
                Amortización Anticipada
              </h2>
              <p class="mt-1.5 text-xs leading-relaxed text-[#4A4E54]">
                Simula aportaciones puntuales o periódicas comparando reducir plazo frente a reducir cuota descontando comisiones legales.
              </p>
            </div>
            <div class="mt-4 text-xs font-semibold text-[#0F3D2E]">
              Simular reducción de plazo →
            </div>
          </a>
        </div>
      </section>
    </main>
  `
})
export class HomeHubPageComponent {
  private readonly router = inject(Router);
  private readonly workspace = inject(ValuriqWorkspaceService);

  readonly principalEur = signal<number>(220000);
  readonly pufAmountEur = signal<number>(12000);
  readonly tinPct = signal<number>(2.85);
  readonly termYears = signal<number>(30);

  readonly pufSimulation = computed(() => {
    const principal = this.principalEur();
    const puf = this.pufAmountEur();
    const tin = this.tinPct();
    const months = this.termYears() * 12;

    const monthlyWithoutPuf = computeFrenchMonthlyPayment(principal, tin, months);
    const monthlyWithPuf = computeFrenchMonthlyPayment(principal + puf, tin, months);
    const monthlyDelta = Math.max(0, monthlyWithPuf - monthlyWithoutPuf);
    const totalPaidForPuf = monthlyDelta * months;
    const hiddenPufInterest = Math.max(0, totalPaidForPuf - puf);
    const interestOverheadPct = puf > 0 ? (hiddenPufInterest / puf) * 100 : 0;

    return {
      monthlyWithoutPuf,
      monthlyWithPuf,
      monthlyDelta,
      totalPaidForPuf,
      hiddenPufInterest,
      interestOverheadPct
    };
  });

  onPrincipalInput(event: Event): void {
    this.principalEur.set(Number((event.target as HTMLInputElement).value));
  }

  onPufInput(event: Event): void {
    this.pufAmountEur.set(Number((event.target as HTMLInputElement).value));
  }

  onTinInput(event: Event): void {
    this.tinPct.set(Number((event.target as HTMLInputElement).value));
  }

  onTermInput(event: Event): void {
    this.termYears.set(Number((event.target as HTMLInputElement).value));
  }

  sendSimulatedCaseToAuditor(): void {
    const offer = structuredClone(DEFAULT_VALURIQ_OFFER);
    const puf = this.pufAmountEur();
    const tinBonified = this.tinPct();
    const baseTin = Math.min(8, tinBonified + 0.4).toFixed(2);

    offer.offer_name = `Simulación PUF ${formatEurEs(puf)} · ${this.termYears()} años`;
    offer.bank_name = 'Oferta Simulada con PUF';
    offer.principal_eur = this.principalEur().toFixed(2);
    offer.term_months = this.termYears() * 12;
    offer.mortgage_type = 'FIXED';
    offer.base_tin_pct = baseTin;
    offer.linked_products = [
      {
        id: 'nomina',
        name: 'Domiciliación de Nómina',
        category: 'PAYROLL',
        bonus_pct: '0.20',
        annual_bank_cost_eur: '0.00',
        annual_market_cost_eur: '0.00',
        apply_ipc: false,
        annual_age_increase_pct: '0.00',
        payment_mode: 'ANNUAL',
        puf_amount_eur: '0.00',
        puf_coverage_years: 10
      },
      {
        id: 'vida_puf',
        name: 'Seguro de Vida PUF Financiado',
        category: 'LIFE_INSURANCE',
        bonus_pct: '0.20',
        annual_bank_cost_eur: '0.00',
        annual_market_cost_eur: '210.00',
        apply_ipc: true,
        annual_age_increase_pct: '2.50',
        payment_mode: 'PUF_FINANCED',
        puf_amount_eur: puf.toFixed(2),
        puf_coverage_years: 10
      }
    ];

    this.workspace.updateActiveOffer(offer);
    this.workspace.activePresetId.set(null);
    this.workspace.activeSlug.set(null);
    void this.router.navigate(['/auditor']);
  }

  launchPresetInAuditor(presetId: string): void {
    this.workspace.activePresetId.set(presetId);
    this.workspace.activeSlug.set(null);
    this.workspace.hasCustomAuditorContext.set(false);
    void this.router.navigate(['/auditor']);
  }

  fmtEur(value: number): string {
    return formatEurEs(value);
  }

  fmtPct(value: number): string {
    return formatPctEs(value, 2);
  }

  fmtDecimal(value: number, digits: number = 1): string {
    return formatDecimalEs(value, digits);
  }
}
