import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  ArcElement,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Legend,
  Tooltip
} from 'chart.js';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import {
  DayOneCostsResult,
  PropertyTaxRegime,
  RegionTaxRule
} from '../../core/models/mortgage.models';
import { ValuriqApiService } from '../../core/services/valuriq-api.service';
import { ValuriqWorkspaceService } from '../../core/services/valuriq-workspace.service';
import {
  extractApiError,
  formatDecimalEs,
  formatEurEs,
  formatPctEs,
  toNumber
} from '../../core/utils/decimal-format';

Chart.register(DoughnutController, ArcElement, Tooltip, Legend);

interface DayOneFormControls {
  property_price_eur: FormControl<string>;
  financing_pct: FormControl<number>;
  region_code: FormControl<string>;
  property_regime: FormControl<PropertyTaxRegime>;
  apply_young_buyer_reduction: FormControl<boolean>;
  gestoria_cost_eur: FormControl<string>;
  appraisal_cost_eur: FormControl<string>;
  real_estate_agency_fee_eur: FormControl<string>;
}

@Component({
  selector: 'app-day-one-costs-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto max-w-[1520px] px-5 py-8 sm:px-8 lg:px-10">
      <header class="mb-6 border-b border-[#E2E0D8] pb-5">
        <span class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
          Paso 01 · Liquidez Inicial de Compraventa
        </span>
        <h1 class="mt-1.5 font-editorial text-3xl font-semibold tracking-tight text-[#111315] sm:text-4xl">
          Calculadora de Dinero Real en Cuenta el Día 1
        </h1>
        <p class="mt-1.5 max-w-3xl text-xs text-[#4A4E54] sm:text-sm">
          Calcula la entrada no financiada, el ITP o IVA+AJD exacto de tu Comunidad Autónoma y los gastos de escritura para saber cuánto efectivo necesitas el día de la firma.
        </p>
      </header>

      <!-- Layout Principal: Configuración (4 cols) + Análisis y Desglose (8 cols) -->
      <div class="grid grid-cols-1 items-start gap-6 pb-12 lg:grid-cols-12">
        <!-- Columna Izquierda (4 cols): Configuración -->
        <section class="rounded-2xl border border-[#E2E0D8] bg-white p-5 sm:p-6 lg:col-span-4">
          <form [formGroup]="form" (ngSubmit)="calculate()" class="space-y-5">
            <!-- Comunidad Autónoma -->
            <div>
              <label class="block text-xs font-semibold text-[#4A4E54]">
                Comunidad Autónoma del Inmueble
              </label>
              <select
                formControlName="region_code"
                class="mt-1.5 w-full rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] px-3 py-2.5 text-sm font-semibold text-[#111315] focus:border-[#0F3D2E] focus:bg-white focus:outline-none"
              >
                @for (reg of regions(); track reg.code) {
                  <option [value]="reg.code">
                    {{ reg.name }} (ITP {{ fmtDecimal(reg.itp_general_pct, 1) }} % / Joven {{ fmtDecimal(reg.itp_young_pct, 1) }} %)
                  </option>
                }
              </select>
            </div>

            <!-- Segunda Mano vs Obra Nueva vs VPO -->
            <div>
              <label class="mb-1.5 block text-xs font-semibold text-[#4A4E54]">
                Tipo de Vivienda
              </label>
              <div class="grid grid-cols-3 gap-1 rounded-xl border border-[#E2E0D8] bg-[#F2EFE9] p-1">
                <button
                  type="button"
                  (click)="setRegime('SECOND_HAND')"
                  [class]="
                    form.controls.property_regime.value === 'SECOND_HAND'
                      ? 'rounded-lg bg-white py-2 text-xs font-bold text-[#111315] transition'
                      : 'rounded-lg py-2 text-xs font-semibold text-[#7A7E85] transition hover:text-[#111315]'
                  "
                >
                  Segunda Mano
                </button>
                <button
                  type="button"
                  (click)="setRegime('NEW_BUILD')"
                  [class]="
                    form.controls.property_regime.value === 'NEW_BUILD'
                      ? 'rounded-lg bg-white py-2 text-xs font-bold text-[#111315] transition'
                      : 'rounded-lg py-2 text-xs font-semibold text-[#7A7E85] transition hover:text-[#111315]'
                  "
                >
                  Obra Nueva
                </button>
                <button
                  type="button"
                  (click)="setRegime('NEW_BUILD_VPO')"
                  [class]="
                    form.controls.property_regime.value === 'NEW_BUILD_VPO'
                      ? 'rounded-lg bg-white py-2 text-xs font-bold text-[#111315] transition'
                      : 'rounded-lg py-2 text-xs font-semibold text-[#7A7E85] transition hover:text-[#111315]'
                  "
                >
                  Obra Nueva VPO
                </button>
              </div>
            </div>

            <!-- Toggle Menor de Edad (Tipo Reducido Joven) -->
            <div class="rounded-xl border border-[#BBDDD0] bg-[#F0F7F4] p-3.5">
              <label class="flex cursor-pointer items-center justify-between gap-3">
                <div>
                  <span class="block text-xs font-bold text-[#111315]">
                    Aplicar bonificación de comprador joven (≤ {{ activeRegionMaxAge() }} años)
                  </span>
                  <span class="mt-0.5 block text-[11px] text-[#4A4E54]">
                    Reduce el ITP o el AJD en primera vivienda habitual según normativa autonómica
                  </span>
                </div>
                <input
                  type="checkbox"
                  formControlName="apply_young_buyer_reduction"
                  class="h-4 w-4 rounded border-[#E2E0D8] text-[#0F3D2E]"
                />
              </label>
            </div>

            <!-- Precio de la Vivienda + Slider -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-xs font-semibold text-[#4A4E54]">Precio de la Vivienda</label>
                <div class="flex gap-1">
                  @for (p of ['180000', '275000', '380000']; track p) {
                    <button
                      type="button"
                      (click)="setQuickPrice(p)"
                      class="rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4A4E54] hover:border-[#111315] hover:text-[#111315]"
                    >
                      {{ +p / 1000 }}k €
                    </button>
                  }
                </div>
              </div>

              <div class="relative">
                <input
                  type="text"
                  formControlName="property_price_eur"
                  class="w-full rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] py-2 pl-3 pr-9 font-mono text-sm font-bold tabular-nums text-[#111315] focus:border-[#0F3D2E] focus:bg-white focus:outline-none"
                />
                <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-bold text-[#7A7E85]">
                  €
                </span>
              </div>

              <input
                type="range"
                min="60000"
                max="1000000"
                step="5000"
                [value]="priceSliderValue()"
                (input)="onPriceSliderInput($event)"
                class="h-1.5 w-full cursor-pointer rounded-lg bg-[#E2E0D8]"
              />
            </div>

            <!-- Porcentaje de Financiación -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-xs font-semibold text-[#4A4E54]">
                  Porcentaje Financiado por el Banco
                </label>
                <span class="rounded-md bg-[#111315] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-white">
                  {{ form.controls.financing_pct.value }} %
                </span>
              </div>

              <input
                type="range"
                min="50"
                max="100"
                step="5"
                formControlName="financing_pct"
                class="h-1.5 w-full cursor-pointer rounded-lg bg-[#E2E0D8]"
              />

              <div class="flex justify-between font-mono text-[11px] text-[#7A7E85]">
                <span>50 %</span>
                <span>70 %</span>
                <span class="font-bold text-[#111315]">80 % (Estándar)</span>
                <span>90 %</span>
                <span>100 %</span>
              </div>
            </div>

            <!-- Gastos Editables -->
            <div class="grid grid-cols-3 gap-2.5 rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3">
              <div>
                <label class="block text-[11px] font-semibold text-[#4A4E54]">Tasación (€)</label>
                <input
                  type="text"
                  formControlName="appraisal_cost_eur"
                  class="mt-1 w-full rounded-lg border border-[#E2E0D8] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#111315] focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[#4A4E54]">Gestoría (€)</label>
                <input
                  type="text"
                  formControlName="gestoria_cost_eur"
                  class="mt-1 w-full rounded-lg border border-[#E2E0D8] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#111315] focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[#4A4E54]">Com. Agencia (€)</label>
                <input
                  type="text"
                  formControlName="real_estate_agency_fee_eur"
                  class="mt-1 w-full rounded-lg border border-[#E2E0D8] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#111315] focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
            </div>
          </form>
        </section>

        <!-- Columna Derecha (8 cols): KPI + Donut Chart.js + Desglose Contable -->
        <section class="space-y-5 lg:col-span-8">
          @if (errorMsg()) {
            <div class="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs font-semibold text-[#B91C1C]">
              {{ errorMsg() }}
            </div>
          }

          @if (result(); as res) {
            <!-- Hero Card Ejecutiva: Efectivo Total Necesario en Cuenta -->
            <div class="rounded-2xl border border-[#26292E] bg-[#111315] p-6 text-white">
              <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span class="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#10B981]">
                    Efectivo Total Necesario en Cuenta el Día 1
                  </span>
                  <div class="mt-2 font-mono text-4xl font-bold tracking-tight tabular-nums text-white sm:text-5xl">
                    {{ fmtEur(res.total_cash_needed_day_one_eur) }}
                  </div>
                  <p class="mt-2 text-xs text-[#C8C4BA]">
                    Incluye la entrada no financiada ({{ fmtDecimal(100 - toNum(res.financing_pct), 0) }} %) más un
                    <strong class="font-semibold text-white">{{ fmtPct(res.taxes_and_expenses_over_price_pct) }}</strong>
                    adicional sobre el precio en impuestos y gastos de compraventa.
                  </p>
                </div>

                @if (toNum(res.young_buyer_tax_savings_eur) > 0) {
                  <div class="shrink-0 rounded-xl border border-[#164E3B] bg-[#0F3D2E] px-4 py-3 text-right">
                    <span class="block text-[10px] font-semibold uppercase tracking-wider text-[#BBDDD0]">
                      Ahorro Fiscal Tipo Joven
                    </span>
                    <span class="font-mono text-xl font-bold tabular-nums text-white">
                      -{{ fmtEur(res.young_buyer_tax_savings_eur) }}
                    </span>
                  </div>
                }
              </div>

              <!-- Barra Proporcional Rápida -->
              <div class="mt-6">
                <div class="flex h-3 w-full overflow-hidden rounded-full bg-[#26292E]">
                  <div
                    class="bg-[#0F3D2E] transition-all duration-300"
                    [style.width.%]="downPaymentSharePct()"
                    title="Entrada no financiada"
                  ></div>
                  <div
                    class="bg-[#B91C1C] transition-all duration-300"
                    [style.width.%]="taxesSharePct()"
                    title="Impuestos Autonómicos"
                  ></div>
                  <div
                    class="bg-[#B45309] transition-all duration-300"
                    [style.width.%]="expensesSharePct()"
                    title="Notaría, Registro, Gestoría y Tasación"
                  ></div>
                </div>

                <div class="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#10B981]"></span>
                    <span class="text-[#C8C4BA]">Entrada:</span>
                    <strong class="whitespace-nowrap font-mono tabular-nums text-white">
                      {{ fmtEur(res.down_payment_eur) }}
                    </strong>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#EF4444]"></span>
                    <span class="text-[#C8C4BA]">Impuestos:</span>
                    <strong class="whitespace-nowrap font-mono tabular-nums text-white">
                      {{ fmtEur(res.total_taxes_eur) }}
                    </strong>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F59E0B]"></span>
                    <span class="text-[#C8C4BA]">Gastos Escritura:</span>
                    <strong class="whitespace-nowrap font-mono tabular-nums text-white">
                      {{ fmtEur(res.total_formalization_expenses_eur) }}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <!-- Grid Interior: Gráfico Donut Chart.js (5 cols) + Desglose Contable (7 cols) -->
            <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <!-- Donut Chart.js -->
              <div class="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-5 xl:col-span-5">
                <div>
                  <span class="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7E85]">
                    Distribución del Desembolso
                  </span>
                  <h3 class="mt-1 text-base font-bold text-[#111315]">
                    Peso de Entrada, Impuestos y Gastos
                  </h3>
                </div>

                <div class="relative mx-auto my-4 h-56 w-full max-w-[260px]">
                  <canvas #dayOneDoughnutCanvas></canvas>
                </div>

                <div class="space-y-2 border-t border-[#E2E0D8] pt-3 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="flex items-center gap-2 text-[#4A4E54]">
                      <span class="h-2.5 w-2.5 rounded-sm bg-[#0F3D2E]"></span>
                      Entrada ({{ downPaymentSharePct() }} %)
                    </span>
                    <span class="font-mono font-bold tabular-nums text-[#111315]">
                      {{ fmtEur(res.down_payment_eur) }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="flex items-center gap-2 text-[#4A4E54]">
                      <span class="h-2.5 w-2.5 rounded-sm bg-[#B91C1C]"></span>
                      Impuestos CCAA ({{ taxesSharePct() }} %)
                    </span>
                    <span class="font-mono font-bold tabular-nums text-[#B91C1C]">
                      {{ fmtEur(res.total_taxes_eur) }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="flex items-center gap-2 text-[#4A4E54]">
                      <span class="h-2.5 w-2.5 rounded-sm bg-[#B45309]"></span>
                      Gastos Formalización ({{ expensesSharePct() }} %)
                    </span>
                    <span class="font-mono font-bold tabular-nums text-[#B45309]">
                      {{ fmtEur(res.total_formalization_expenses_eur) }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Desglose Contable -->
              <div class="rounded-2xl border border-[#E2E0D8] bg-white p-5 sm:p-6 xl:col-span-7">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E0D8] pb-3">
                  <h3 class="text-base font-bold text-[#111315]">
                    Desglose Contable en {{ res.region.name }}
                  </h3>
                  <span class="rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#111315]">
                    Hipoteca: {{ fmtEur(res.mortgage_principal_eur) }}
                  </span>
                </div>

                <p class="mt-3 rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] px-3.5 py-2 text-xs text-[#4A4E54]">
                  {{ res.region.notes }}
                </p>

                @if (res.young_buyer_price_cap_warning) {
                  <div class="mt-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs font-medium text-[#B45309]">
                    ⚠ {{ res.young_buyer_price_cap_warning }}
                  </div>
                }

                <div class="mt-4 divide-y divide-[#E2E0D8] text-xs sm:text-sm">
                  <div class="flex items-center justify-between py-2.5">
                    <span class="font-medium text-[#4A4E54]">
                      Entrada aportada ({{ fmtDecimal(100 - toNum(res.financing_pct), 0) }} % sobre {{ fmtEur(res.property_price_eur) }})
                    </span>
                    <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#111315]">
                      {{ fmtEur(res.down_payment_eur) }}
                    </span>
                  </div>

                  @if (res.property_regime === 'SECOND_HAND') {
                    <div class="flex items-center justify-between py-2.5">
                      <span class="font-medium text-[#4A4E54]">
                        Impuesto de Transmisiones Patrimoniales (ITP · {{ fmtPct(res.applied_itp_pct) }})
                      </span>
                      <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#B91C1C]">
                        {{ fmtEur(res.itp_amount_eur) }}
                      </span>
                    </div>
                  } @else {
                    <div class="flex items-center justify-between py-2.5">
                      <span class="font-medium text-[#4A4E54]">
                        {{ res.indirect_tax_name }} Obra Nueva ({{ fmtPct(res.applied_iva_pct) }})
                      </span>
                      <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#B91C1C]">
                        {{ fmtEur(res.iva_amount_eur) }}
                      </span>
                    </div>
                    <div class="flex items-center justify-between py-2.5">
                      <span class="font-medium text-[#4A4E54]">
                        Actos Jurídicos Documentados (AJD · {{ fmtPct(res.applied_ajd_pct) }})
                      </span>
                      <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#B91C1C]">
                        {{ fmtEur(res.ajd_amount_eur) }}
                      </span>
                    </div>
                  }

                  <div class="flex items-center justify-between py-2.5">
                    <span class="text-[#4A4E54]">Arancel de Notaría (Escritura de Compraventa)</span>
                    <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                      {{ fmtEur(res.notary_cost_eur) }}
                    </span>
                  </div>

                  <div class="flex items-center justify-between py-2.5">
                    <span class="text-[#4A4E54]">Arancel de Registro de la Propiedad</span>
                    <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                      {{ fmtEur(res.registry_cost_eur) }}
                    </span>
                  </div>

                  <div class="flex items-center justify-between py-2.5">
                    <span class="text-[#4A4E54]">Gestoría y Tramitación Liquidación Impuestos</span>
                    <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                      {{ fmtEur(res.gestoria_cost_eur) }}
                    </span>
                  </div>

                  <div class="flex items-center justify-between py-2.5">
                    <span class="text-[#4A4E54]">Tasación Oficial Homologada (Banco de España)</span>
                    <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                      {{ fmtEur(res.appraisal_cost_eur) }}
                    </span>
                  </div>

                  @if (toNum(res.real_estate_agency_fee_eur) > 0) {
                    <div class="flex items-center justify-between py-2.5">
                      <span class="text-[#4A4E54]">Honorarios Agencia Inmobiliaria</span>
                      <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                        {{ fmtEur(res.real_estate_agency_fee_eur) }}
                      </span>
                    </div>
                  }
                </div>

                <!-- CTA Directo Conectado al Store -->
                <div class="mt-6 flex flex-col items-center justify-between gap-3 rounded-xl border border-[#BBDDD0] bg-[#F0F7F4] p-4 sm:flex-row">
                  <div>
                    <span class="block text-xs font-bold text-[#111315]">
                      Capital a solicitar: {{ fmtEur(res.mortgage_principal_eur) }}
                    </span>
                    <span class="block text-[11px] text-[#4A4E54]">
                      Continúa al auditor con este capital y tasación precargados sin volver a escribirlos
                    </span>
                  </div>

                  <button
                    type="button"
                    (click)="sendToAuditor(res)"
                    class="w-full shrink-0 rounded-xl bg-[#0F3D2E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#164E3B] sm:w-auto"
                  >
                    Auditar hipoteca por {{ fmtEur(res.mortgage_principal_eur) }} →
                  </button>
                </div>
              </div>
            </div>
          }
        </section>
      </div>
    </main>
  `
})
export class DayOneCostsPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ValuriqApiService);
  private readonly workspace = inject(ValuriqWorkspaceService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly dayOneDoughnutCanvas =
    viewChild<ElementRef<HTMLCanvasElement>>('dayOneDoughnutCanvas');

  readonly regions = signal<RegionTaxRule[]>([]);
  readonly selectedRegionCode = signal<string>('MADRID');
  readonly result = signal<DayOneCostsResult | null>(null);
  readonly errorMsg = signal<string | null>(null);

  private chartInstance: Chart<'doughnut'> | null = null;

  readonly form = new FormGroup<DayOneFormControls>({
    property_price_eur: new FormControl<string>('275000', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    financing_pct: new FormControl<number>(80, {
      nonNullable: true,
      validators: [Validators.required]
    }),
    region_code: new FormControl<string>('MADRID', {
      nonNullable: true
    }),
    property_regime: new FormControl<PropertyTaxRegime>('SECOND_HAND', {
      nonNullable: true
    }),
    apply_young_buyer_reduction: new FormControl<boolean>(false, {
      nonNullable: true
    }),
    gestoria_cost_eur: new FormControl<string>('400', { nonNullable: true }),
    appraisal_cost_eur: new FormControl<string>('450', { nonNullable: true }),
    real_estate_agency_fee_eur: new FormControl<string>('0', {
      nonNullable: true
    })
  });

  readonly activeRegionMaxAge = computed<number>(() => {
    const code = this.selectedRegionCode();
    const found = this.regions().find((r) => r.code === code);
    if (found) {
      return found.young_max_age;
    }
    return this.result()?.region.young_max_age ?? 35;
  });

  readonly downPaymentSharePct = computed<number>(() => {
    const res = this.result();
    if (!res) return 70;
    const tot = Math.max(1, toNumber(res.total_cash_needed_day_one_eur));
    return Math.round((toNumber(res.down_payment_eur) / tot) * 100);
  });

  readonly taxesSharePct = computed<number>(() => {
    const res = this.result();
    if (!res) return 20;
    const tot = Math.max(1, toNumber(res.total_cash_needed_day_one_eur));
    return Math.round((toNumber(res.total_taxes_eur) / tot) * 100);
  });

  readonly expensesSharePct = computed<number>(() => {
    return Math.max(1, 100 - this.downPaymentSharePct() - this.taxesSharePct());
  });

  constructor() {
    effect(() => {
      const res = this.result();
      const canvasRef = this.dayOneDoughnutCanvas();
      if (res && canvasRef) {
        this.renderDoughnut(res, canvasRef.nativeElement);
      }
    });
  }

  ngOnInit(): void {
    this.api.getSpanishTaxRegions().subscribe({
      next: (items) => {
        this.regions.set(items);
      }
    });

    this.form.controls.region_code.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((code) => {
        this.selectedRegionCode.set(code);
      });

    this.form.valueChanges
      .pipe(
        debounceTime(250),
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.calculate();
      });

    this.calculate();
  }

  ngOnDestroy(): void {
    this.destroyChart();
  }

  setRegime(regime: PropertyTaxRegime): void {
    this.form.controls.property_regime.setValue(regime);
  }

  setQuickPrice(price: string): void {
    this.form.controls.property_price_eur.setValue(price);
  }

  priceSliderValue(): number {
    return Math.max(
      60000,
      Math.min(1000000, toNumber(this.form.controls.property_price_eur.value) || 275000)
    );
  }

  onPriceSliderInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.form.controls.property_price_eur.setValue(target.value);
  }

  calculate(): void {
    const raw = this.form.getRawValue();
    this.selectedRegionCode.set(raw.region_code);
    this.errorMsg.set(null);
    this.api
      .calculateDayOneCosts({
        property_price_eur: raw.property_price_eur,
        financing_pct: String(raw.financing_pct),
        region_code: raw.region_code,
        property_regime: raw.property_regime,
        apply_young_buyer_reduction: raw.apply_young_buyer_reduction,
        gestoria_cost_eur: raw.gestoria_cost_eur,
        appraisal_cost_eur: raw.appraisal_cost_eur,
        real_estate_agency_fee_eur: raw.real_estate_agency_fee_eur
      })
      .subscribe({
        next: (res) => {
          this.result.set(res);
          this.workspace.lastDayOneResult.set(res);
        },
        error: (err) => {
          this.errorMsg.set(
            extractApiError(err, 'No se pudo calcular los gastos de compraventa.')
          );
        }
      });
  }

  sendToAuditor(res: DayOneCostsResult): void {
    this.workspace.applyDayOneResultToActiveOffer(res);
    this.router.navigate(['/auditor']);
  }

  fmtEur(value: string | number | null | undefined): string {
    return formatEurEs(value);
  }

  fmtPct(value: string | number | null | undefined): string {
    return formatPctEs(value, 2);
  }

  fmtDecimal(value: string | number | null | undefined, digits: number = 2): string {
    return formatDecimalEs(value, digits);
  }

  toNum(value: string | number | null | undefined): number {
    return toNumber(value);
  }

  private renderDoughnut(
    res: DayOneCostsResult,
    canvas: HTMLCanvasElement
  ): void {
    this.destroyChart();

    const config: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: [
          'Entrada no financiada',
          'Impuestos autonómicos',
          'Notaría, Registro y otros'
        ],
        datasets: [
          {
            data: [
              toNumber(res.down_payment_eur),
              toNumber(res.total_taxes_eur),
              toNumber(res.total_formalization_expenses_eur)
            ],
            backgroundColor: ['#0F3D2E', '#B91C1C', '#B45309'],
            borderColor: '#FFFFFF',
            borderWidth: 2,
            hoverOffset: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                `${ctx.label}: ${formatEurEs(ctx.parsed)}`
            }
          }
        }
      }
    };

    this.chartInstance = new Chart(canvas, config);
  }

  private destroyChart(): void {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }
  }
}
