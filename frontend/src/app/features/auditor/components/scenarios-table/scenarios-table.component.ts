import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal
} from '@angular/core';

import { MortgageAuditResult } from '../../../../core/models/mortgage.models';
import {
  formatEurEs,
  formatPctEs
} from '../../../../core/utils/decimal-format';

@Component({
  selector: 'app-scenarios-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let res = auditResult();
    @let sa = res.scenario_a_all_bonified;
    @let sb = res.scenario_b_unbonified;
    @let sc = res.scenario_c_optimal;

    <section class="rounded-2xl border border-[#E2E0D8] bg-white p-5 sm:p-6">
      <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 class="text-base font-bold text-[#111315]">
            Matriz Financiera Detallada de los 3 Escenarios
          </h3>
          <p class="text-xs text-[#7A7E85]">
            Cifras exactas en aritmética Decimal (ROUND_HALF_UP) con partidas desglosadas
          </p>
        </div>

        <button
          type="button"
          (click)="toggleRanking()"
          class="inline-flex items-center gap-2 self-start rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] px-3.5 py-2 text-xs font-semibold text-[#111315] transition hover:border-[#111315]"
        >
          @if (showFullRanking()) {
            Ocultar ranking de combinaciones ({{ res.ranking.length }})
          } @else {
            Ver ranking completo ({{ res.ranking.length }} combinaciones)
          }
        </button>
      </div>

      <!-- Matriz Financiera -->
      <div class="mt-4 overflow-x-auto rounded-xl border border-[#E2E0D8]">
        <table class="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr class="border-b border-[#E2E0D8] bg-[#F2EFE9] text-[11px] font-bold uppercase tracking-wider text-[#4A4E54]">
              <th class="px-4 py-3">Partida Financiera</th>
              <th class="whitespace-nowrap px-4 py-3 text-right text-[#B91C1C]">
                Escenario A · 100 % Banco
              </th>
              <th class="whitespace-nowrap px-4 py-3 text-right text-[#4A4E54]">
                Escenario B · 0 % Banco
              </th>
              <th class="whitespace-nowrap bg-[#F0F7F4] px-4 py-3 text-right text-[#0F3D2E]">
                Escenario C · Óptimo Valuriq
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[#E2E0D8] font-mono text-xs tabular-nums">
            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Vinculaciones Aceptadas
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right font-sans text-[#4A4E54]">
                {{ sa.accepted_product_ids.length }} de {{ res.offer.linked_products.length }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right font-sans text-[#4A4E54]">
                0 de {{ res.offer.linked_products.length }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right font-sans font-bold text-[#0F3D2E]">
                {{ sc.accepted_product_ids.length }} de {{ res.offer.linked_products.length }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                TIN Nominal Aplicado
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#111315]">
                {{ fmtPct(sa.effective_initial_tin_pct) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#111315]">
                {{ fmtPct(sb.effective_initial_tin_pct) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right font-bold text-[#047857]">
                {{ fmtPct(sc.effective_initial_tin_pct) }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Cuota Mensual Hipotecaria (Solo Préstamo)
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#111315]">
                {{ fmtEur(sa.initial_monthly_payment_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#111315]">
                {{ fmtEur(sb.initial_monthly_payment_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right font-semibold text-[#111315]">
                {{ fmtEur(sc.initial_monthly_payment_eur) }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Desembolso Mensual Real (Año 1 con Seguros)
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right font-semibold text-[#B91C1C]">
                {{ fmtEur(sa.initial_total_monthly_outflow_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#111315]">
                {{ fmtEur(sb.initial_total_monthly_outflow_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right font-bold text-[#047857]">
                {{ fmtEur(sc.initial_total_monthly_outflow_eur) }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Capital Principal Amortizado
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#4A4E54]">
                {{ fmtEur(sa.principal_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#4A4E54]">
                {{ fmtEur(sb.principal_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right text-[#111315]">
                {{ fmtEur(sc.principal_eur) }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Gastos Iniciales (Apertura + Tasación + Otros)
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#4A4E54]">
                {{ fmtEur(sa.initial_expenses_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#4A4E54]">
                {{ fmtEur(sb.initial_expenses_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right text-[#111315]">
                {{ fmtEur(sc.initial_expenses_eur) }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Intereses Hipotecarios Totales
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#4A4E54]">
                {{ fmtEur(sa.total_interest_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#4A4E54]">
                {{ fmtEur(sb.total_interest_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right font-semibold text-[#111315]">
                {{ fmtEur(sc.total_interest_eur) }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Coste Total en Seguros y Vinculaciones
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right font-semibold text-[#B91C1C]">
                {{ fmtEur(sa.total_linked_cost_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#4A4E54]">
                {{ fmtEur(sb.total_linked_cost_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right font-semibold text-[#047857]">
                {{ fmtEur(sc.total_linked_cost_eur) }}
              </td>
            </tr>

            <tr class="hover:bg-[#F7F6F2]/70">
              <td class="px-4 py-2.5 font-sans font-medium text-[#4A4E54]">
                Sobrecoste Vinculaciones vs. Mercado Libre
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right font-bold text-[#B91C1C]">
                +{{ fmtEur(sa.total_linked_overcost_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right text-[#7A7E85]">
                0,00 €
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4]/50 px-4 py-2.5 text-right font-semibold text-[#111315]">
                +{{ fmtEur(sc.total_linked_overcost_eur) }}
              </td>
            </tr>

            <tr class="bg-[#F2EFE9] font-bold">
              <td class="px-4 py-3 font-sans text-[#111315]">
                TAE REAL OCULTA (TIR Anualizada)
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right text-[#B91C1C]">
                {{ fmtPct(sa.tae_real_pct) }}
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right text-[#111315]">
                {{ fmtPct(sb.tae_real_pct) }}
              </td>
              <td class="whitespace-nowrap bg-[#F0F7F4] px-4 py-3 text-right font-bold text-[#0F3D2E]">
                {{ fmtPct(sc.tae_real_pct) }}
              </td>
            </tr>

            <tr class="bg-[#111315] text-white">
              <td class="px-4 py-3.5 font-sans font-bold">
                DESEMBOLSO TOTAL REAL
              </td>
              <td class="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#FCA5A5]">
                {{ fmtEur(sa.total_cost_eur) }}
              </td>
              <td class="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#C8C4BA]">
                {{ fmtEur(sb.total_cost_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#0F3D2E] px-4 py-3.5 text-right text-sm font-bold text-white">
                {{ fmtEur(sc.total_cost_eur) }}
              </td>
            </tr>

            <tr class="bg-[#F0F7F4] font-bold">
              <td class="px-4 py-3 font-sans text-[#111315]">
                Ahorro Neto vs. Escenario A (100 % Banco)
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right text-[#7A7E85]">
                0,00 €
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right text-[#111315]">
                +{{ fmtEur(sb.savings_vs_all_bonified_eur) }}
              </td>
              <td class="whitespace-nowrap bg-[#BBDDD0]/40 px-4 py-3 text-right font-bold text-[#0F3D2E]">
                +{{ fmtEur(sc.savings_vs_all_bonified_eur) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Ranking Completo de las Combinaciones Auditadas -->
      @if (showFullRanking()) {
        <div class="mt-5 rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-4">
          <h4 class="mb-3 text-xs font-bold uppercase tracking-wider text-[#4A4E54]">
            Ranking de las {{ res.ranking.length }} Combinaciones Auditadas (Ordenadas de Menor a Mayor Coste Real)
          </h4>
          <div class="max-h-80 overflow-y-auto rounded-lg border border-[#E2E0D8] bg-white scroller">
            <table class="w-full min-w-[650px] border-collapse text-left text-xs">
              <thead class="sticky top-0 border-b border-[#E2E0D8] bg-[#F2EFE9] text-[11px] font-bold uppercase text-[#4A4E54]">
                <tr>
                  <th class="px-3.5 py-2.5">Pos.</th>
                  <th class="px-3.5 py-2.5">Combinación de Vinculaciones</th>
                  <th class="whitespace-nowrap px-3.5 py-2.5 text-right">TIN</th>
                  <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Cuota Mes</th>
                  <th class="whitespace-nowrap px-3.5 py-2.5 text-right">TAE Real</th>
                  <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Desembolso Total</th>
                  <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Ahorro vs. Banco</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E2E0D8] font-mono tabular-nums">
                @for (combo of res.ranking; track combo.combination_id) {
                  <tr
                    [class]="
                      combo.rank === 1
                        ? 'bg-[#F0F7F4] font-semibold hover:bg-[#BBDDD0]/30'
                        : 'hover:bg-[#F7F6F2]'
                    "
                  >
                    <td class="whitespace-nowrap px-3.5 py-2 font-bold text-[#111315]">#{{ combo.rank }}</td>
                    <td class="px-3.5 py-2 font-sans text-[#111315]">
                      @if (combo.accepted_product_names.length > 0) {
                        {{ combo.accepted_product_names.join(' + ') }}
                      } @else {
                        <span class="italic text-[#7A7E85]">Ninguna (0 % vinculación)</span>
                      }
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-2 text-right text-[#4A4E54]">
                      {{ fmtPct(combo.effective_initial_tin_pct) }}
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-2 text-right text-[#4A4E54]">
                      {{ fmtEur(combo.initial_monthly_payment_eur) }}
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-2 text-right font-semibold text-[#111315]">
                      {{ fmtPct(combo.tae_real_pct) }}
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-2 text-right font-bold text-[#111315]">
                      {{ fmtEur(combo.total_cost_eur) }}
                    </td>
                    <td
                      [class]="
                        combo.rank === 1
                          ? 'whitespace-nowrap px-3.5 py-2 text-right font-bold text-[#0F3D2E]'
                          : 'whitespace-nowrap px-3.5 py-2 text-right font-semibold text-[#4A4E54]'
                      "
                    >
                      {{ fmtEur(combo.savings_vs_all_bonified_eur) }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </section>
  `
})
export class ScenariosTableComponent {
  readonly auditResult = input.required<MortgageAuditResult>();
  readonly showFullRanking = signal<boolean>(true);

  toggleRanking(): void {
    this.showFullRanking.update((v) => !v);
  }

  fmtEur(value: string | number | null | undefined): string {
    return formatEurEs(value);
  }

  fmtPct(value: string | number | null | undefined): string {
    return formatPctEs(value, 2);
  }
}
