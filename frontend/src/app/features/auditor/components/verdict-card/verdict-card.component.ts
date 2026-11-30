import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input
} from '@angular/core';

import {
  DynamicUnlinkingStrategyResult,
  LinkedProduct,
  MortgageAuditResult
} from '../../../../core/models/mortgage.models';
import {
  formatDecimalEs,
  formatEurEs,
  formatPctEs,
  toNumber
} from '../../../../core/utils/decimal-format';

interface ProductDecisionView {
  product: LinkedProduct;
  accepted: boolean;
  isPuf: boolean;
  pufExtraInterestEur: number;
  bankCost: number;
  marketCost: number;
  annualOvercostEur: number;
  bankBarPct: number;
  marketBarPct: number;
}

@Component({
  selector: 'app-verdict-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let res = auditResult();
    @let sa = res.scenario_a_all_bonified;
    @let sb = res.scenario_b_unbonified;
    @let sc = res.scenario_c_optimal;
    @let dyn = dynamicStrategy();

    <div class="space-y-5">
      <!-- 1. HERO BENTO EDITORIAL -->
      <section class="overflow-hidden rounded-2xl border border-[#E2E0D8] bg-white">
        <!-- Franja Superior Limpia -->
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E0D8] bg-[#F2EFE9]/70 px-5 py-3">
          <div class="flex flex-wrap items-center gap-2 text-xs text-[#4A4E54]">
            <span class="inline-flex h-2 w-2 rounded-full bg-[#0F3D2E]"></span>
            <span class="font-semibold text-[#111315]">
              {{ res.total_combinations_evaluated }} escenarios auditados
            </span>
            <span class="text-[#7A7E85]">·</span>
            <span>{{ res.offer.bank_name }}</span>
            <span class="text-[#7A7E85]">·</span>
            <span class="text-[#7A7E85]">{{ res.offer.offer_name }}</span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            @if (totalPufExtraInterestEur() > 0) {
              <span
                class="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#B91C1C]"
              >
                PUF detectada: +{{ fmtEur(totalPufExtraInterestEur()) }} en intereses ocultos
              </span>
            }

            @if (res.verdict.break_even_year !== null) {
              <span
                class="inline-flex items-center gap-1.5 rounded-full border border-[#BBDDD0] bg-[#F0F7F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]"
              >
                @if (res.verdict.break_even_year === 1) {
                  Punto de equilibrio: Rentable desde el 1.er año
                } @else {
                  Punto de equilibrio: Cruce en el Año {{ res.verdict.break_even_year }}
                }
              </span>
            }
          </div>
        </div>

        <!-- Bloque Dividido: Decisión Escaneable + Tarjeta Ejecutiva Oscura -->
        <div class="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:items-stretch">
          <div class="flex flex-col justify-between space-y-5 lg:col-span-7">
            <div class="space-y-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7A7E85]">
                  Decisión Óptima de Contratación
                </span>
                <span class="font-mono text-xs font-semibold tabular-nums text-[#0F3D2E]">
                  TIN Óptimo {{ fmtPct(sc.effective_initial_tin_pct) }} · TAE Real {{ fmtPct(sc.tae_real_pct) }}
                </span>
              </div>

              <!-- Chips: Aceptar vs Rechazar -->
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <!-- Bloque Aceptar -->
                <div class="rounded-xl border border-[#BBDDD0] bg-[#F0F7F4] p-3.5">
                  <div class="flex items-center gap-1.5 text-xs font-bold text-[#0F3D2E]">
                    <svg class="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fill-rule="evenodd"
                        d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                        clip-rule="evenodd"
                      />
                    </svg>
                    <span>Aceptar con el banco ({{ sc.accepted_product_names.length }})</span>
                  </div>
                  <div class="mt-2.5 flex flex-wrap gap-1.5">
                    @if (sc.accepted_product_names.length > 0) {
                      @for (name of sc.accepted_product_names; track name) {
                        <span
                          class="inline-flex items-center rounded-lg border border-[#BBDDD0] bg-white px-2.5 py-1 text-xs font-semibold text-[#111315]"
                        >
                          {{ name }}
                        </span>
                      }
                    } @else {
                      <span class="text-xs italic text-[#4A4E54]">
                        Ninguna (Hipoteca 100 % sin vincular)
                      </span>
                    }
                  </div>
                </div>

                <!-- Bloque Rechazar -->
                <div class="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5">
                  <div class="flex items-center gap-1.5 text-xs font-bold text-[#B91C1C]">
                    <svg class="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z"
                      />
                    </svg>
                    <span>Rechazar del banco ({{ sc.rejected_product_names.length }})</span>
                  </div>
                  <div class="mt-2.5 flex flex-wrap gap-1.5">
                    @if (sc.rejected_product_names.length > 0) {
                      @for (name of sc.rejected_product_names; track name) {
                        <span
                          class="inline-flex items-center rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 text-xs font-semibold text-[#111315]"
                        >
                          {{ name }}
                        </span>
                      }
                    } @else {
                      <span class="text-xs italic text-[#4A4E54]">
                        Ninguna (Todas las vinculaciones compensan)
                      </span>
                    }
                  </div>
                </div>
              </div>
            </div>

            <!-- Barra Visual de "Índice de Trampa Bancaria" -->
            <div class="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-4">
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span class="font-bold text-[#111315]">
                  Índice de Trampa Bancaria (TIN Publicitado vs. TAE Real Oculta)
                </span>
                <span
                  class="whitespace-nowrap rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#B91C1C]"
                >
                  +{{ fmtDecimal(res.verdict.hidden_tae_spread_pct) }} pp ocultos
                </span>
              </div>

              <div class="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#E2E0D8]">
                <div
                  class="bg-[#111315] transition-all duration-300"
                  [style.width.%]="tinBarSharePct()"
                  title="TIN Gancho Publicitado"
                ></div>
                <div
                  class="bg-[#B91C1C] transition-all duration-300"
                  [style.width.%]="100 - tinBarSharePct()"
                  title="Sobrecoste Oculto de Vinculaciones y Gastos"
                ></div>
              </div>

              <div class="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span class="inline-block h-2 w-2 rounded-full bg-[#111315]"></span>
                  <span class="ml-1 text-[#7A7E85]">TIN Gancho:</span>
                  <strong class="ml-1 whitespace-nowrap font-mono tabular-nums text-[#111315]">
                    {{ fmtPct(sa.effective_initial_tin_pct) }}
                  </strong>
                </div>
                <div class="text-center">
                  <span class="inline-block h-2 w-2 rounded-full bg-[#B91C1C]"></span>
                  <span class="ml-1 text-[#7A7E85]">TAE Real Banco:</span>
                  <strong class="ml-1 whitespace-nowrap font-mono tabular-nums text-[#B91C1C]">
                    {{ fmtPct(sa.tae_real_pct) }}
                  </strong>
                </div>
                <div class="text-right">
                  <span class="inline-block h-2 w-2 rounded-full bg-[#0F3D2E]"></span>
                  <span class="ml-1 text-[#7A7E85]">TAE Óptima:</span>
                  <strong class="ml-1 whitespace-nowrap font-mono tabular-nums text-[#047857]">
                    {{ fmtPct(sc.tae_real_pct) }}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <!-- Derecha (5 cols): Tarjeta Ejecutiva #111315 de Ahorro Neto Total -->
          <div class="lg:col-span-5">
            <div
              class="flex h-full flex-col justify-between rounded-2xl border border-[#26292E] bg-[#111315] p-5 text-white sm:p-6"
            >
              <div>
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#10B981]">
                    Ahorro Neto Total Auditado
                  </span>
                  <span class="rounded-md border border-[#26292E] bg-[#1D2024] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#C8C4BA]">
                    {{ res.offer.term_months / 12 }} años
                  </span>
                </div>

                <div class="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-white sm:text-4xl">
                  {{ fmtEur(res.verdict.net_savings_vs_all_bonified_eur) }}
                </div>
                <p class="mt-1.5 text-xs text-[#C8C4BA]">
                  Ahorro real frente a la hipoteca 100 % bonificada del banco
                </p>
              </div>

              <div class="mt-5 space-y-2.5 border-t border-[#26292E] pt-4 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[#C8C4BA]">Ahorro vs. sin vincular (B):</span>
                  <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#10B981]">
                    +{{ fmtEur(res.verdict.net_savings_vs_unbonified_eur) }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[#C8C4BA]">Sobrecoste en seguros evitado:</span>
                  <span class="whitespace-nowrap font-mono font-bold tabular-nums text-white">
                    {{ fmtEur(avoidedOvercostEur()) }}
                  </span>
                </div>
                @if (dyn && toNum(dyn.extra_savings_vs_static_optimum_eur) > 0) {
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[#BBDDD0]">Ahorro extra cancelando por años:</span>
                    <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#10B981]">
                      +{{ fmtEur(dyn.extra_savings_vs_static_optimum_eur) }}
                    </span>
                  </div>
                } @else {
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[#C8C4BA]">Desembolso real Mes 1 (con seguros):</span>
                    <span class="whitespace-nowrap font-mono font-bold tabular-nums text-white">
                      {{ fmtEur(sc.initial_total_monthly_outflow_eur) }}/mes
                    </span>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. PLAN ÓPTIMO POR AÑOS (DESVINCULACIÓN DINÁMICA) -->
      @if (dyn && dyn.product_strategies.length > 0) {
        <section class="rounded-2xl border border-[#E2E0D8] bg-white p-5 sm:p-6">
          <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded-md border border-[#BBDDD0] bg-[#F0F7F4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0F3D2E]">
                  Desvinculación Dinámica
                </span>
                <h3 class="text-sm font-bold text-[#111315] sm:text-base">
                  Plan Óptimo por Años (¿En qué año exacto cancelar cada seguro?)
                </h3>
              </div>
              <p class="mt-1 text-xs text-[#7A7E85]">
                A medida que baja el saldo pendiente de tu hipoteca, la bonificación del TIN ahorra menos intereses mientras la prima anual del seguro sube.
              </p>
            </div>

            <div class="shrink-0 rounded-xl border border-[#BBDDD0] bg-[#F0F7F4] px-4 py-2.5 text-right">
              <span class="block text-[10px] font-bold uppercase tracking-wider text-[#0F3D2E]">
                @if (toNum(dyn.extra_savings_vs_static_optimum_eur) > 0) {
                  Ahorro Extra vs. Óptimo Estático
                } @else {
                  Ahorro Total Plan por Años
                }
              </span>
              <span class="font-mono text-lg font-bold tabular-nums text-[#047857]">
                @if (toNum(dyn.extra_savings_vs_static_optimum_eur) > 0) {
                  +{{ fmtEur(dyn.extra_savings_vs_static_optimum_eur) }}
                } @else {
                  {{ fmtEur(dyn.total_savings_vs_all_bonified_eur) }}
                }
              </span>
            </div>
          </div>

          <div class="mt-4 space-y-3">
            @for (strat of dyn.product_strategies; track strat.product_id) {
              @let keepPct = Math.round((strat.keep_years / strat.total_years) * 100);

              <div class="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-bold text-[#111315] sm:text-sm">
                      {{ strat.product_name }}
                    </span>
                    <span class="rounded-md border border-[#E2E0D8] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#4A4E54]">
                      -{{ fmtPct(strat.bonus_pct) }} TIN
                    </span>
                    @if (strat.payment_mode === 'PUF_FINANCED' && toNum(strat.puf_extra_interest_eur) > 0) {
                      <span class="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#B91C1C]">
                        PUF · Genera +{{ fmtEur(strat.puf_extra_interest_eur) }} en intereses ocultos
                      </span>
                    }
                  </div>

                  <span
                    [class]="
                      strat.keep_years === 0
                        ? 'rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-bold text-[#B91C1C]'
                        : strat.keep_years === strat.total_years
                          ? 'rounded-lg border border-[#BBDDD0] bg-[#F0F7F4] px-2.5 py-1 text-xs font-bold text-[#047857]'
                          : 'rounded-lg bg-[#111315] px-2.5 py-1 text-xs font-bold text-white'
                    "
                  >
                    {{ strat.recommendation }}
                  </span>
                </div>

                <!-- Línea de Tiempo Visual -->
                <div class="mt-3">
                  @if (strat.keep_years === strat.total_years) {
                    <div class="flex h-6 w-full items-center justify-between rounded-lg bg-[#0F3D2E] px-3 text-[11px] font-semibold text-white">
                      <span>Años 1–{{ strat.total_years }}: Mantener con el banco toda la hipoteca</span>
                      <span class="font-mono tabular-nums">100 % del plazo</span>
                    </div>
                  } @else if (strat.keep_years === 0) {
                    <div class="flex h-6 w-full items-center justify-between rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-[11px] font-bold text-[#B91C1C]">
                      <span>Años 1–{{ strat.total_years }}: Rechazar desde el día 1 (Contratar en mercado libre / prescindir)</span>
                      <span class="font-mono tabular-nums">0 años en banco</span>
                    </div>
                  } @else {
                    <div class="flex h-7 w-full items-center overflow-hidden rounded-lg border border-[#E2E0D8] bg-[#EFECE4] text-[11px] font-bold">
                      <div
                        class="flex h-full items-center justify-center truncate bg-[#0F3D2E] px-2.5 text-white"
                        [style.width.%]="Math.max(18, keepPct)"
                      >
                        Años 1–{{ strat.keep_years }}: Con el banco
                      </div>
                      <div class="flex h-full shrink-0 items-center bg-[#111315] px-2.5 font-mono text-[10px] text-[#10B981]">
                        ✂ Año {{ strat.cancel_at_year }}: Cancelar
                      </div>
                      <div class="flex h-full flex-1 items-center justify-center truncate bg-white px-2.5 text-[#4A4E54]">
                        Años {{ strat.cancel_at_year }}–{{ strat.total_years }}: Seguro libre
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </section>
      }

      <!-- 3. AUDITORÍA INDIVIDUAL DE PRODUCTOS -->
      @if (productDecisions().length > 0) {
        <section class="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-[#111315]">
                Auditoría Individual de Productos Vinculados (Coste Banco vs. Mercado Libre)
              </h3>
              <p class="text-xs text-[#7A7E85]">
                Comparación de prima anual o Prima Única Financiada (PUF) y sobrecoste por vinculación
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            @for (item of productDecisions(); track item.product.id) {
              <div
                [class]="
                  item.accepted
                    ? 'flex flex-col justify-between rounded-xl border border-[#BBDDD0] bg-[#F0F7F4]/60 p-4'
                    : 'flex flex-col justify-between rounded-xl border border-[#E2E0D8] bg-white p-4'
                "
              >
                <div>
                  <div class="flex items-center justify-between gap-2">
                    <span
                      [class]="
                        item.accepted
                          ? 'inline-flex items-center gap-1 rounded-md border border-[#BBDDD0] bg-[#F0F7F4] px-2 py-0.5 text-[11px] font-bold text-[#047857]'
                          : 'inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#B91C1C]'
                      "
                    >
                      @if (item.accepted) {
                        ✓ Aceptar
                      } @else {
                        ✕ Rechazar
                      }
                    </span>
                    <span class="whitespace-nowrap rounded-md border border-[#E2E0D8] bg-[#F7F6F2] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#111315]">
                      -{{ fmtPct(item.product.bonus_pct) }}
                    </span>
                  </div>

                  <p class="mt-2.5 text-sm font-bold text-[#111315]">
                    {{ item.product.name }}
                  </p>

                  @if (item.isPuf) {
                    <span class="mt-1.5 inline-block rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#B91C1C]">
                      PUF {{ fmtEur(item.product.puf_amount_eur) }} · +{{ fmtEur(item.pufExtraInterestEur) }} intereses ocultos
                    </span>
                  }
                </div>

                <!-- Mini Barras Proporcionales -->
                <div class="mt-3.5 space-y-2 border-t border-[#E2E0D8] pt-3 text-xs">
                  <div>
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="text-[#7A7E85]">
                        @if (item.isPuf) {
                          PUF anualizada ({{ item.product.puf_coverage_years || 10 }}a)
                        } @else {
                          Banco
                        }
                      </span>
                      <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                        {{ fmtEur(item.bankCost) }}/año
                      </span>
                    </div>
                    <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                      <div
                        [class]="item.accepted ? 'h-full rounded-full bg-[#0F3D2E]' : 'h-full rounded-full bg-[#B91C1C]'"
                        [style.width.%]="item.bankBarPct"
                      ></div>
                    </div>
                  </div>

                  <div>
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="text-[#7A7E85]">Mercado libre</span>
                      <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#4A4E54]">
                        {{ fmtEur(item.marketCost) }}/año
                      </span>
                    </div>
                    <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                      <div
                        class="h-full rounded-full bg-[#7A7E85]"
                        [style.width.%]="item.marketBarPct"
                      ></div>
                    </div>
                  </div>

                  <div class="flex items-center justify-between pt-1 text-[11px]">
                    <span class="font-medium text-[#7A7E85]">Sobrecoste Año 1:</span>
                    <span
                      [class]="
                        item.annualOvercostEur <= 0
                          ? 'whitespace-nowrap font-mono font-bold tabular-nums text-[#047857]'
                          : 'whitespace-nowrap font-mono font-bold tabular-nums text-[#B91C1C]'
                      "
                    >
                      {{ item.annualOvercostEur > 0 ? '+' : '' }}{{ fmtEur(item.annualOvercostEur) }}/año
                    </span>
                  </div>
                </div>
              </div>
            }
          </div>
        </section>
      }

      <!-- 4. RESUMEN DE LOS 3 ESCENARIOS (A / B / C) -->
      <section class="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <!-- Escenario A -->
        <div class="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div>
            <div class="flex items-center justify-between">
              <span class="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                Escenario A · 100 % Banco
              </span>
              <span class="font-mono text-xs tabular-nums text-[#7A7E85]">
                {{ sa.accepted_product_ids.length }}/{{ res.offer.linked_products.length }} vinc.
              </span>
            </div>

            <div class="mt-4 flex items-baseline justify-between rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3">
              <div>
                <span class="block text-[10px] font-bold uppercase tracking-wider text-[#B91C1C]">
                  TAE Real Oculta
                </span>
                <span class="font-mono text-2xl font-bold tabular-nums text-[#B91C1C]">
                  {{ fmtPct(sa.tae_real_pct) }}
                </span>
              </div>
              <div class="text-right">
                <span class="block text-[10px] uppercase text-[#7A7E85]">TIN Publicitado</span>
                <span class="font-mono text-sm font-bold tabular-nums text-[#111315]">
                  {{ fmtPct(sa.effective_initial_tin_pct) }}
                </span>
              </div>
            </div>

            <div class="mt-4 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Cuota hipotecaria:</span>
                <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                  {{ fmtEur(sa.initial_monthly_payment_eur) }}/mes
                </span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Cuota real Mes 1 (con seguros):</span>
                <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#B91C1C]">
                  {{ fmtEur(sa.initial_total_monthly_outflow_eur) }}/mes
                </span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Total en vinculaciones:</span>
                <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#B91C1C]">
                  {{ fmtEur(sa.total_linked_cost_eur) }}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-4 border-t border-[#E2E0D8] pt-3">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-xs font-semibold text-[#7A7E85]">Desembolso Total</span>
              <span class="whitespace-nowrap font-mono text-base font-bold tabular-nums text-[#111315]">
                {{ fmtEur(sa.total_cost_eur) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Escenario B -->
        <div class="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div>
            <div class="flex items-center justify-between">
              <span class="rounded-md border border-[#E2E0D8] bg-[#F2EFE9] px-2.5 py-0.5 text-[11px] font-bold text-[#4A4E54]">
                Escenario B · 0 % Banco
              </span>
              <span class="font-mono text-xs tabular-nums text-[#7A7E85]">
                0/{{ res.offer.linked_products.length }} vinc.
              </span>
            </div>

            <div class="mt-4 flex items-baseline justify-between rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3">
              <div>
                <span class="block text-[10px] font-bold uppercase tracking-wider text-[#7A7E85]">
                  TAE Real Libre
                </span>
                <span class="font-mono text-2xl font-bold tabular-nums text-[#111315]">
                  {{ fmtPct(sb.tae_real_pct) }}
                </span>
              </div>
              <div class="text-right">
                <span class="block text-[10px] uppercase text-[#7A7E85]">TIN Base</span>
                <span class="font-mono text-sm font-bold tabular-nums text-[#4A4E54]">
                  {{ fmtPct(sb.effective_initial_tin_pct) }}
                </span>
              </div>
            </div>

            <div class="mt-4 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Cuota hipotecaria:</span>
                <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                  {{ fmtEur(sb.initial_monthly_payment_eur) }}/mes
                </span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Cuota real Mes 1 (con seguros):</span>
                <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#111315]">
                  {{ fmtEur(sb.initial_total_monthly_outflow_eur) }}/mes
                </span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Seguros mercado libre:</span>
                <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#4A4E54]">
                  {{ fmtEur(sb.total_linked_cost_eur) }}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-4 border-t border-[#E2E0D8] pt-3">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-xs font-semibold text-[#7A7E85]">Desembolso Total</span>
              <span class="whitespace-nowrap font-mono text-base font-bold tabular-nums text-[#111315]">
                {{ fmtEur(sb.total_cost_eur) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Escenario C -->
        <div class="flex flex-col justify-between rounded-2xl border-2 border-[#0F3D2E] bg-white p-5">
          <div>
            <div class="flex items-center justify-between">
              <span class="inline-flex items-center gap-1 rounded-md bg-[#0F3D2E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                ✓ Escenario C · Óptimo Valuriq
              </span>
              <span class="font-mono text-xs font-semibold tabular-nums text-[#0F3D2E]">
                {{ sc.accepted_product_ids.length }}/{{ res.offer.linked_products.length }} vinc.
              </span>
            </div>

            <div class="mt-4 flex items-baseline justify-between rounded-xl border border-[#BBDDD0] bg-[#F0F7F4] p-3">
              <div>
                <span class="block text-[10px] font-bold uppercase tracking-wider text-[#0F3D2E]">
                  TAE Real Mínima
                </span>
                <span class="font-mono text-2xl font-bold tabular-nums text-[#047857]">
                  {{ fmtPct(sc.tae_real_pct) }}
                </span>
              </div>
              <div class="text-right">
                <span class="block text-[10px] uppercase text-[#0F3D2E]/80">TIN Efectivo</span>
                <span class="font-mono text-sm font-bold tabular-nums text-[#111315]">
                  {{ fmtPct(sc.effective_initial_tin_pct) }}
                </span>
              </div>
            </div>

            <div class="mt-4 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Cuota hipotecaria:</span>
                <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#111315]">
                  {{ fmtEur(sc.initial_monthly_payment_eur) }}/mes
                </span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Cuota real Mes 1 (con seguros):</span>
                <span class="whitespace-nowrap font-mono font-bold tabular-nums text-[#047857]">
                  {{ fmtEur(sc.initial_total_monthly_outflow_eur) }}/mes
                </span>
              </div>
              <div class="flex items-center justify-between gap-2 text-[#4A4E54]">
                <span>Seguros optimizados:</span>
                <span class="whitespace-nowrap font-mono font-semibold tabular-nums text-[#047857]">
                  {{ fmtEur(sc.total_linked_cost_eur) }}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-4 border-t border-[#E2E0D8] pt-3">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-xs font-bold text-[#0F3D2E]">Desembolso Total</span>
              <span class="whitespace-nowrap font-mono text-base font-bold tabular-nums text-[#0F3D2E]">
                {{ fmtEur(sc.total_cost_eur) }}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  `
})
export class VerdictCardComponent {
  protected readonly Math = Math;

  readonly auditResult = input.required<MortgageAuditResult>();
  readonly dynamicStrategy = input<DynamicUnlinkingStrategyResult | null>(null);

  readonly totalPufExtraInterestEur = computed<number>(() => {
    const res = this.auditResult();
    return toNumber(res.scenario_a_all_bonified.puf_extra_interest_eur);
  });

  readonly tinBarSharePct = computed<number>(() => {
    const res = this.auditResult();
    const tin = Math.max(0, toNumber(res.scenario_a_all_bonified.effective_initial_tin_pct));
    const tae = Math.max(0.01, toNumber(res.scenario_a_all_bonified.tae_real_pct));
    const pct = Math.round((tin / tae) * 100);
    return Math.max(15, Math.min(95, pct));
  });

  readonly productDecisions = computed<ProductDecisionView[]>(() => {
    const res = this.auditResult();
    const dyn = this.dynamicStrategy();
    const acceptedSet = new Set(res.scenario_c_optimal.accepted_product_ids);

    const effectiveAnnualBankCost = (p: LinkedProduct): number => {
      if (p.payment_mode === 'PUF_FINANCED') {
        const cov = Math.max(1, p.puf_coverage_years || 10);
        return toNumber(p.puf_amount_eur) / cov;
      }
      return toNumber(p.annual_bank_cost_eur);
    };

    const maxAnnualCost = Math.max(
      1,
      ...res.offer.linked_products.map((p) =>
        Math.max(effectiveAnnualBankCost(p), toNumber(p.annual_market_cost_eur))
      )
    );

    return res.offer.linked_products.map((product) => {
      const isPuf = product.payment_mode === 'PUF_FINANCED';
      const bankCost = effectiveAnnualBankCost(product);
      const marketCost = toNumber(product.annual_market_cost_eur);
      const stratItem = dyn?.product_strategies.find((s) => s.product_id === product.id);
      const pufExtra = stratItem
        ? toNumber(stratItem.puf_extra_interest_eur)
        : isPuf
          ? toNumber(res.scenario_a_all_bonified.puf_extra_interest_eur)
          : 0;

      return {
        product,
        accepted: acceptedSet.has(product.id),
        isPuf,
        pufExtraInterestEur: pufExtra,
        bankCost,
        marketCost,
        annualOvercostEur: bankCost - marketCost,
        bankBarPct: bankCost > 0 ? Math.max(6, Math.round((bankCost / maxAnnualCost) * 100)) : 0,
        marketBarPct: marketCost > 0 ? Math.max(6, Math.round((marketCost / maxAnnualCost) * 100)) : 0
      };
    });
  });

  readonly avoidedOvercostEur = computed<number>(() => {
    const res = this.auditResult();
    return (
      toNumber(res.scenario_a_all_bonified.total_linked_overcost_eur) -
      toNumber(res.scenario_c_optimal.total_linked_overcost_eur)
    );
  });

  fmtEur(value: string | number | null | undefined): string {
    return formatEurEs(value);
  }

  fmtPct(value: string | number | null | undefined): string {
    return formatPctEs(value, 2);
  }

  fmtDecimal(value: string | number | null | undefined): string {
    return formatDecimalEs(value, 2);
  }

  toNum(value: string | number | null | undefined): number {
    return toNumber(value);
  }
}
