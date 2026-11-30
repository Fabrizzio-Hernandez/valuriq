import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  MortgageAuditResult,
  StressTestResult
} from '../../../../core/models/mortgage.models';
import { ValuriqApiService } from '../../../../core/services/valuriq-api.service';
import { ValuriqWorkspaceService } from '../../../../core/services/valuriq-workspace.service';
import {
  extractApiError,
  formatDecimalEs,
  formatEurEs,
  formatPctEs,
  toNumber
} from '../../../../core/utils/decimal-format';

@Component({
  selector: 'app-stress-test-card',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rounded-2xl border border-[#E2E0D8] bg-white p-5 sm:p-6">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span class="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F3D2E]">
            Criterio de Solvencia · Banco de España (Límite 35 %)
          </span>
          <h3 class="mt-0.5 text-base font-bold text-[#111315]">
            Tasa de Esfuerzo del Hogar y Test de Estrés de Euríbor
          </h3>
        </div>

        <!-- Input de Ingresos Netos Mensuales del Hogar -->
        <div class="flex items-center gap-2">
          <label class="text-xs font-semibold text-[#4A4E54]">
            Ingresos netos hogar:
          </label>
          <div class="relative w-36">
            <input
              type="text"
              [ngModel]="incomeInput()"
              (ngModelChange)="onIncomeChange($event)"
              (keyup.enter)="runTest()"
              class="w-full rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] py-1.5 pl-3 pr-12 font-mono text-xs font-bold tabular-nums text-[#111315] focus:border-[#0F3D2E] focus:bg-white focus:outline-none"
            />
            <span class="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] font-semibold text-[#7A7E85]">
              €/mes
            </span>
          </div>
          <button
            type="button"
            (click)="runTest()"
            [disabled]="loading()"
            class="rounded-xl bg-[#0F3D2E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#164E3B] disabled:opacity-50"
          >
            {{ loading() ? 'Calculando...' : 'Calcular' }}
          </button>
        </div>
      </div>

      @if (errorMsg()) {
        <div class="mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
          {{ errorMsg() }}
        </div>
      }

      @if (stressResult(); as st) {
        <!-- Semáforo de Tasa de Esfuerzo Actual -->
        <div class="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-4 lg:grid-cols-12 lg:items-center">
          <div class="lg:col-span-7">
            <div class="flex flex-wrap items-center gap-2">
              <span
                [class]="
                  st.initial_risk_level === 'HEALTHY'
                    ? 'rounded-md border border-[#BBDDD0] bg-[#F0F7F4] px-2.5 py-0.5 text-xs font-bold text-[#047857]'
                    : st.initial_risk_level === 'TIGHT'
                      ? 'rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-bold text-[#B45309]'
                      : 'rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-bold text-[#B91C1C]'
                "
              >
                @if (st.initial_risk_level === 'HEALTHY') {
                  ✓ Saludable (≤ 30 %)
                } @else if (st.initial_risk_level === 'TIGHT') {
                  ⚠ Ajustada (30 % – 35 %)
                } @else {
                  ✕ Riesgo BdE (> 35 %)
                }
              </span>
              <span class="text-sm font-bold text-[#111315]">
                {{ st.verdict_headline }}
              </span>
            </div>
            <p class="mt-1.5 text-xs leading-relaxed text-[#4A4E54]">
              {{ st.verdict_explanation }}
            </p>
          </div>

          <div class="grid grid-cols-2 gap-2.5 text-xs lg:col-span-5">
            <div class="rounded-xl border border-[#E2E0D8] bg-white p-3">
              <span class="block text-[10px] font-semibold uppercase text-[#7A7E85]">
                Desembolso Mes 1
              </span>
              <span class="mt-0.5 block font-mono text-base font-bold tabular-nums text-[#111315]">
                {{ fmtEur(st.initial_total_monthly_outflow_eur) }}
              </span>
              <span class="text-[11px] text-[#4A4E54]">
                Esfuerzo: {{ fmtPct(st.initial_effort_ratio_pct) }}
              </span>
            </div>

            <div class="rounded-xl border border-[#E2E0D8] bg-white p-3">
              <span class="block text-[10px] font-semibold uppercase text-[#7A7E85]">
                Tope 35 % Banco España
              </span>
              <span class="mt-0.5 block font-mono text-base font-bold tabular-nums text-[#0F3D2E]">
                {{ fmtEur(st.max_recommended_monthly_outflow_35_pct_eur) }}
              </span>
              <span class="text-[11px] text-[#4A4E54]">
                30 % prudente: {{ fmtEur(st.max_prudent_monthly_outflow_30_pct_eur) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Tabla de Escenarios de Estrés de Euríbor -->
        <div class="mt-4 overflow-x-auto rounded-xl border border-[#E2E0D8]">
          <table class="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr class="border-b border-[#E2E0D8] bg-[#F2EFE9] text-[11px] font-bold uppercase text-[#4A4E54]">
                <th class="px-3.5 py-2.5">Escenario Euríbor</th>
                <th class="whitespace-nowrap px-3.5 py-2.5 text-right">TIN Efectivo</th>
                <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Cuota Hipoteca</th>
                <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Total con Seguros</th>
                <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Variación Mes</th>
                <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Tasa Esfuerzo</th>
                <th class="whitespace-nowrap px-3.5 py-2.5 text-right">Estado BdE</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E2E0D8] font-mono tabular-nums">
              @for (s of st.scenarios; track s.euribor_pct) {
                <tr class="hover:bg-[#F7F6F2]">
                  <td class="whitespace-nowrap px-3.5 py-2.5 font-sans font-bold text-[#111315]">
                    Euríbor al {{ fmtPct(s.euribor_pct) }}
                  </td>
                  <td class="whitespace-nowrap px-3.5 py-2.5 text-right text-[#4A4E54]">
                    {{ fmtPct(s.effective_tin_pct) }}
                  </td>
                  <td class="whitespace-nowrap px-3.5 py-2.5 text-right text-[#111315]">
                    {{ fmtEur(s.monthly_mortgage_payment_eur) }}
                  </td>
                  <td class="whitespace-nowrap px-3.5 py-2.5 text-right font-bold text-[#111315]">
                    {{ fmtEur(s.total_monthly_outflow_eur) }}
                  </td>
                  <td
                    [class]="
                      toNum(s.delta_vs_initial_outflow_eur) > 0
                        ? 'whitespace-nowrap px-3.5 py-2.5 text-right font-semibold text-[#B91C1C]'
                        : 'whitespace-nowrap px-3.5 py-2.5 text-right text-[#7A7E85]'
                    "
                  >
                    @if (toNum(s.delta_vs_initial_outflow_eur) > 0) {
                      +{{ fmtEur(s.delta_vs_initial_outflow_eur) }}
                    } @else {
                      {{ fmtEur(s.delta_vs_initial_outflow_eur) }}
                    }
                  </td>
                  <td class="whitespace-nowrap px-3.5 py-2.5 text-right font-bold text-[#111315]">
                    {{ fmtPct(s.effort_ratio_pct) }}
                  </td>
                  <td class="whitespace-nowrap px-3.5 py-2.5 text-right font-sans">
                    <span
                      [class]="
                        s.risk_level === 'HEALTHY'
                          ? 'rounded-md border border-[#BBDDD0] bg-[#F0F7F4] px-2 py-0.5 text-[10px] font-bold text-[#047857]'
                          : s.risk_level === 'TIGHT'
                            ? 'rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-bold text-[#B45309]'
                            : 'rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]'
                      "
                    >
                      @if (s.risk_level === 'HEALTHY') {
                        Saludable
                      } @else if (s.risk_level === 'TIGHT') {
                        Ajustado
                      } @else {
                        Supera 35 %
                      }
                    </span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `
})
export class StressTestCardComponent {
  private readonly api = inject(ValuriqApiService);
  private readonly workspace = inject(ValuriqWorkspaceService);

  readonly auditResult = input.required<MortgageAuditResult>();
  readonly incomeInput = signal<string>(this.workspace.monthlyNetHouseholdIncomeEur());
  readonly stressResult = signal<StressTestResult | null>(null);
  readonly loading = signal<boolean>(false);
  readonly errorMsg = signal<string | null>(null);

  constructor() {
    effect(() => {
      const res = this.auditResult();
      if (res) {
        untracked(() => this.runTest());
      }
    });
  }

  onIncomeChange(val: string): void {
    this.incomeInput.set(val);
    this.workspace.monthlyNetHouseholdIncomeEur.set(val);
  }

  runTest(): void {
    const res = this.auditResult();
    const incomeVal = Math.max(500, toNumber(this.incomeInput()) || 3500);
    this.loading.set(true);
    this.errorMsg.set(null);

    this.api
      .runStressTest(
        res.offer,
        incomeVal,
        res.scenario_c_optimal.accepted_product_ids
      )
      .subscribe({
        next: (st) => {
          this.stressResult.set(st);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMsg.set(
            extractApiError(err, 'No se pudo ejecutar el test de estrés de Euríbor.')
          );
          this.loading.set(false);
        }
      });
  }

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
