import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppLink } from '../../components/ui/AppLink';
import { labHref } from '../../state/urlSync';
import { DecayDemo, GridDemo, ThomasDemo } from './demos';
import { GLOSSARY } from './glossary';
import { Tex } from './Tex';

const P = ({ children }: { children: ReactNode }) => <p className="my-2 leading-relaxed text-muted">{children}</p>;
const Try = ({ href, children }: { href: string; children: ReactNode }) => (
  <p className="my-2">
    <AppLink href={href} className="text-psi-re underline underline-offset-2">
      ▶ {children}
    </AppLink>
  </p>
);
const H3 = ({ children }: { children: ReactNode }) => <h3 className="mb-0 mt-4 text-[13px] font-semibold text-fg">{children}</h3>;
const Li = ({ children }: { children: ReactNode }) => <li className="my-0.5 text-muted">{children}</li>;

interface Section {
  id: string;
  title: string;
  body: ReactNode;
}

const SECTIONS: readonly Section[] = [
  {
    id: 'tunneling',
    title: '1. Tunneling vs classical',
    body: (
      <>
        <P>
          Roll a ball at a hill that is too high and it stops and rolls back: it needs energy <em>E</em> larger than the hill height{' '}
          <em>V₀</em> to get over. A quantum particle is not a point but a wave, and a wave does not stop dead at an edge. It leaks into the
          hill, shrinking as it goes. If the hill is thin enough, some of that wave is still there on the other side, so there is a real
          chance of finding the particle past a barrier it &ldquo;could not&rdquo; cross.
        </P>
        <P>
          The lab shows both predictions side by side: the classical card says T = 0 for E &lt; V₀ and T = 1 for E &gt; V₀, while the
          quantum solution gives smooth, non-zero values (and even some reflection above the barrier).
        </P>
        <Try href="/?p=rect&E=0.5&V=1&a=0.6">Open the lab with E = 0.5 eV, V₀ = 1 eV, a = 0.6 nm</Try>
      </>
    ),
  },
  {
    id: 'wavefunction',
    title: '2. The wavefunction and the Born rule',
    body: (
      <>
        <P>
          The state of the particle is a complex function ψ(x). It has a real part and an imaginary part (cyan and violet in the lab).
          Neither is directly measurable, but together they give the <strong className="text-fg">probability density</strong>
        </P>
        <Tex
          block
        >{String.raw`\rho(x)=|\psi(x)|^2=(\operatorname{Re}\psi)^2+(\operatorname{Im}\psi)^2 ,\qquad P(a\le x\le b)=\int_a^b \rho\,dx .`}</Tex>
        <P>
          That is the Born rule. The green |ψ|² panel in the lab is exactly ρ(x). A travelling wave has constant |ψ| (the particle is
          equally likely anywhere); interference between the incoming and reflected waves makes the ripples you see left of the barrier.
        </P>
      </>
    ),
  },
  {
    id: 'tise',
    title: '3. The Schrödinger equation and our units',
    body: (
      <>
        <P>For a particle of fixed energy E in a potential V(x), the time-independent Schrödinger equation (TISE) in one dimension is</P>
        <Tex block>{String.raw`-\frac{\hbar^2}{2m}\frac{d^2\psi}{dx^2}+V(x)\,\psi=E\,\psi .`}</Tex>
        <P>
          Read it as &ldquo;curvature of ψ = (V − E) × ψ × constant&rdquo;. Where E &gt; V the right side has the opposite sign to ψ, so ψ
          curves back toward zero and oscillates. Where E &lt; V it has the same sign, so ψ curves away from zero and grows or decays
          exponentially.
        </P>
        <H3>Units</H3>
        <P>
          Everything is in electron-volts, nanometres and electron masses. The only constant needed is{' '}
          <Tex>{String.raw`C=\hbar^2/2m_e=0.0380998\ \text{eV·nm}^2`}</Tex>, so for mass ratio m:
        </P>
        <Tex block>{String.raw`k=\sqrt{\frac{m\,(E-V)}{C}}\ \ (E>V),\qquad \kappa=\sqrt{\frac{m\,(V-E)}{C}}\ \ (E<V).`}</Tex>
      </>
    ),
  },
  {
    id: 'scattering',
    title: '4. Scattering: T, R and conservation',
    body: (
      <>
        <P>
          The setup is a scattering experiment. A wave comes in from the left, part is reflected, part is transmitted, and nothing comes in
          from the right:
        </P>
        <Tex
          block
        >{String.raw`\psi(x)=\begin{cases} e^{ikx}+r\,e^{-ikx} & x<0\ \text{(incident + reflected)}\\ \ \ \text{solution inside the barrier} & 0<x<a\\ t\,e^{ik'x} & x>a\ \text{(transmitted only)}\end{cases}`}</Tex>
        <P>
          The fractions of the incoming <em>probability current</em> that come back and go through are R = |r|² and T = (k′/k)|t|². The k′/k
          factor matters when the potential on the right differs from the left (as in the field-tilted preset), because current depends on
          speed as well as amplitude.
        </P>
        <P>
          Probability cannot appear or vanish, so <strong className="text-fg">T + R = 1</strong>. The lab shows |T + R − 1| live as a check
          on the numerics; it sits near 1e-14.
        </P>
      </>
    ),
  },
  {
    id: 'evanescent',
    title: '5. Inside the barrier: evanescent decay',
    body: (
      <>
        <P>
          For E &lt; V₀ the solution inside the barrier is a mix of e^(κx) and e^(−κx). The decaying part dominates, so the density falls
          like e^(−2κx). Crossing a thickness a costs roughly
        </P>
        <Tex block>{String.raw`T\approx \frac{16E(V_0-E)}{V_0^2}\,e^{-2\kappa a}.`}</Tex>
        <P>
          The exponent is why tunneling is so sensitive: adding a fraction of a nanometre, or a few tenths of an eV, changes T by orders of
          magnitude. It is also why heavy particles essentially never tunnel (κ grows like √m).
        </P>
        <DecayDemo />
        <Try href="/?p=rect&E=0.3&V=1&a=1&v=sweepA">See T(a) fall exponentially (log scale)</Try>
      </>
    ),
  },
  {
    id: 'over-barrier',
    title: '6. Above the barrier: reflection and resonances',
    body: (
      <>
        <P>
          For E &gt; V₀ a classical particle always passes. A wave still partly reflects wherever V changes suddenly, and the reflections
          from the front and back edges of a slab interfere. When the extra phase accumulated inside is a whole number of half-wavelengths,{' '}
          <Tex>{String.raw`k_2 a=n\pi`}</Tex>, the two reflections cancel and <strong className="text-fg">T = 1</strong>. Between these
          resonances T dips below 1.
        </P>
        <Try href="/?p=rect&E=2&V=1&a=0.8&v=sweepE">Watch T(E) oscillate above V₀ (resonances)</Try>
        <P>
          The double-barrier preset has sharper versions of this: energies between the barriers that fit the gap form resonant peaks where T
          jumps up, the principle behind resonant-tunneling diodes.
        </P>
        <Try href="/?p=double&E=0.3&V=1&a=0.3&w=1&v=sweepE">T(E) for the double barrier</Try>
      </>
    ),
  },
  {
    id: 'analytic',
    title: '7. The closed-form answer for one rectangle',
    body: (
      <>
        <P>Matching ψ and ψ′ at both edges of a single rectangular barrier gives an exact formula. With κ and k₂ as above:</P>
        <Tex
          block
        >{String.raw`T=\left[1+\frac{V_0^2\sinh^2(\kappa a)}{4E(V_0-E)}\right]^{-1}\ (E<V_0),\qquad T=\left[1+\frac{V_0^2\sin^2(k_2 a)}{4E(E-V_0)}\right]^{-1}\ (E>V_0).`}</Tex>
        <P>
          This is the &ldquo;analytic&rdquo; reference in the validation pane. For very thick barriers sinh² would overflow, so the code
          switches to the asymptotic e^(−2κa) form.
        </P>
      </>
    ),
  },
  {
    id: 'fdm',
    title: '8. Finite differences: turning calculus into a linear system',
    body: (
      <>
        <P>
          Only a few potentials have closed forms. The finite difference method works for any V(x). Put grid points x_j = x₀ + jh and
          replace the second derivative by its neighbours:
        </P>
        <Tex
          block
        >{String.raw`\psi''(x_j)\approx\frac{\psi_{j-1}-2\psi_j+\psi_{j+1}}{h^2}\ \Rightarrow\ \psi_{j-1}+\Big(-2-\tfrac{(V_j-E)h^2 m}{C}\Big)\psi_j+\psi_{j+1}=0 .`}</Tex>
        <P>
          One equation per grid point, each touching only j−1, j, j+1: a <strong className="text-fg">tridiagonal</strong> system. The
          potential at each node is the average of V over its cell, so a barrier edge that falls between nodes keeps the right area.
        </P>
        <H3>How fine must the grid be?</H3>
        <P>
          What matters is k·h, the phase the wave advances per step. The app picks h so that k·h ≤ 0.1 at the largest local wavenumber (and
          h ≤ 5 pm), which gives about 60 points per wavelength.
        </P>
        <GridDemo />
        <Try href="/?v=converge">See the error shrink as the grid is refined</Try>
      </>
    ),
  },
  {
    id: 'boundaries',
    title: '9. Boundary conditions that let waves leave',
    body: (
      <>
        <P>
          The grid is finite but the physics is not. At the left edge we impose ψ = incident + reflected, at the right edge ψ = outgoing
          only. Written as equations on ψ₀ and ψ_(N−1) these become the first and last rows of the same tridiagonal system, with the
          incident wave on the right-hand side.
        </P>
        <P>
          A subtle point: the boundary rows use the <em>discrete</em> wavenumber q, defined by cos(qh) = 1 − (E−V)h² m/(2C), which is the
          exact wavenumber of a wave on the grid. Using the continuum k instead would add a small spurious reflection and T + R would miss 1
          by O(h²). With q, flux is conserved to rounding, and accuracy is judged separately against the analytic and transfer-matrix
          references.
        </P>
      </>
    ),
  },
  {
    id: 'thomas',
    title: '10. The Thomas algorithm',
    body: (
      <>
        <P>
          A general N×N solve costs O(N³). A tridiagonal one needs only a forward sweep that eliminates the lower diagonal, then a backward
          sweep, in O(N) operations. With sub/main/super diagonals a, b, c and right-hand side d:
        </P>
        <Tex
          block
        >{String.raw`m_j=b_j-a_jc'_{j-1},\quad c'_j=\frac{c_j}{m_j},\quad d'_j=\frac{d_j-a_jd'_{j-1}}{m_j},\qquad x_{N-1}=d'_{N-1},\ \ x_j=d'_j-c'_jx_{j+1}.`}</Tex>
        <P>
          The app does this with complex numbers because ψ is complex. No row swapping is needed: the pivots always stay in the upper half
          of the complex plane, so they cannot hit zero. At N = 16 000 a solve takes about 0.4 ms, which is why sliders can redraw
          everything live.
        </P>
        <ThomasDemo />
      </>
    ),
  },
  {
    id: 'tmm',
    title: '11. The transfer-matrix method (independent check)',
    body: (
      <>
        <P>
          For a potential made of flat slabs, ψ and ψ′ can be carried across each slab exactly with a 2×2 matrix (cos/sin where E &gt; V,
          cosh/sinh where E &lt; V). Start on the right with a pure outgoing wave, multiply leftward through the slabs, and read off the
          incident and reflected amplitudes on the left. No grid is involved, so agreement with the FDM result is real evidence.
        </P>
        <P>
          The double barrier and custom layers are exactly piecewise constant. The field-tilted barrier is a slope, so the reference
          approximates it with 400 thin steps and is labelled &ldquo;staircase&rdquo; in the validation pane.
        </P>
      </>
    ),
  },
  {
    id: 'validation',
    title: '12. Validation and convergence',
    body: (
      <>
        <P>Every solution is checked three ways, with the tolerances shown in the Validation pane:</P>
        <ul className="my-2 list-disc pl-5">
          <Li>flux: |T + R − 1| &lt; 1e-3 (actual ≈ 1e-14);</Li>
          <Li>against the closed form (rectangle) within 1 % relative error;</Li>
          <Li>against the transfer matrix within 1 % relative (absolute 1e-6 when the reference is below 1e-4).</Li>
        </ul>
        <P>
          The status is <em>pass</em>, <em>warn</em> (using more than half a tolerance) or <em>fail</em>. The Converge view goes one step
          further: it re-solves with k·h from 0.8 down to 0.03, plots error against h on log–log axes, and fits the slope. The scheme is
          second order, so the points follow the slope-2 guide line.
        </P>
        <Try href="/?v=converge&p=rect&E=0.5&V=1&a=0.6">Open the convergence plot</Try>
      </>
    ),
  },
  {
    id: 'packets',
    title: '13. Wavepackets and Crank–Nicolson',
    body: (
      <>
        <P>
          The stationary solution describes a steady beam. To watch a single particle, use a Gaussian wavepacket: a bundle of waves around
          k₀ that moves at the group velocity v = ħk₀/m. The Packet view evolves it with the time-dependent equation
        </P>
        <Tex block>{String.raw`i\hbar\,\partial_t\psi=-\tfrac{C}{m}\,\partial_x^2\psi+V\psi .`}</Tex>
        <P>
          using the <strong className="text-fg">Crank–Nicolson</strong> scheme, which averages the Hamiltonian between old and new time:{' '}
          <Tex>{String.raw`(1+\tfrac{i\Delta t}{2\hbar}H)\psi^{n+1}=(1-\tfrac{i\Delta t}{2\hbar}H)\psi^{n}`}</Tex>. It is second order,
          unconditionally stable and unitary, so total probability stays exactly 1. Each step is another tridiagonal solve, and because the
          matrix never changes it is factorised once and reused.
        </P>
        <P>
          When the packet is narrow in energy, the fraction that ends up on the right equals the stationary T(E₀); the lab prints both so
          you can compare. Wide packets average T over a range of energies, which is why they can differ. A narrower σ means a broader
          momentum spread (Δx·Δk ≥ ½).
        </P>
        <Try href="/?v=packet&p=rect&E=0.5&V=1&a=0.6">Release a packet at E = 0.5 eV</Try>
      </>
    ),
  },
  {
    id: 'mass',
    title: '14. Mass, and where tunneling shows up',
    body: (
      <>
        <P>
          κ ∝ √m, so tunneling probability collapses as particles get heavier. The electron, proton and alpha presets (1, 1836 and 7294 mₑ)
          make that vivid: the same barrier that passes a visible fraction of electrons is essentially opaque to protons. (Extremely heavy
          settings need very fine grids and may be refused with a clear message.)
        </P>
        <Try href="/?p=rect&E=0.5&V=1&a=0.3&m=1836.15">Same barrier, a proton instead of an electron</Try>
        <H3>Real-world appearances</H3>
        <ul className="my-2 list-disc pl-5">
          <Li>Scanning tunneling microscope: the current falls ≈ e^(−2κd) with tip–surface distance d, resolving single atoms.</Li>
          <Li>
            Alpha decay: an alpha particle tunnels out of the nucleus; tiny differences in energy change half-lives by many orders of
            magnitude.
          </Li>
          <Li>Flash memory: electrons tunnel through a thin oxide to charge or discharge a floating gate.</Li>
          <Li>
            Tunnel and resonant-tunneling diodes: current through one or two thin barriers, with resonant peaks like the double-barrier
            preset.
          </Li>
          <Li>Nuclear fusion in stars: protons tunnel through their mutual repulsion at temperatures far too low for them to climb it.</Li>
        </ul>
      </>
    ),
  },
  {
    id: 'using',
    title: '15. Using the app',
    body: (
      <>
        <ul className="my-2 list-disc pl-5">
          <Li>
            <strong className="text-fg">Lab</strong>: drag the amber energy line, barrier plateau and edges on the plot, or use the sliders.
            Presets: rectangular, double, field-tilted, and Draw (up to six layers you edit yourself).
          </Li>
          <Li>
            <strong className="text-fg">T(E) / T(a)</strong>: transmission against energy or width, FDM against the reference and the
            classical step. Toggle log T. Click or drag the plot to set E or a.
          </Li>
          <Li>
            <strong className="text-fg">Packet</strong>: animated Crank–Nicolson wavepacket with speed and width controls.
          </Li>
          <Li>
            <strong className="text-fg">Converge</strong>: error against grid step, with the fitted order.
          </Li>
          <Li>
            <strong className="text-fg">Particle</strong>: electron, proton, alpha, or any mass from 0.05 to 10 000 mₑ.
          </Li>
          <Li>
            <strong className="text-fg">PNG / CSV / link</strong>: export the current plot, export its values, or copy a link that reopens
            exactly this setup (parameters live in the query string).
          </Li>
          <Li>
            <strong className="text-fg">Method</strong> (M): the stencil and live matrix rows.{' '}
            <strong className="text-fg">Validation</strong> (V): the three checks.
          </Li>
          <Li>Keyboard: 1–4 presets, E/H/W focus sliders, R reset, ⌘/Ctrl+K command palette, ? help.</Li>
          <Li>Offline: after the first load the app is cached and works with no network. Nothing is sent anywhere.</Li>
        </ul>
        <p className="my-2">
          <AppLink href={labHref()} className="text-psi-re underline underline-offset-2">
            ▶ Back to the lab
          </AppLink>
        </p>
      </>
    ),
  },
];

function Glossary() {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? GLOSSARY.filter((t) => t.term.toLowerCase().includes(n) || t.def.toLowerCase().includes(n)) : GLOSSARY;
  }, [q]);
  return (
    <>
      <label className="qt-label mb-1 block" htmlFor="glossary-filter">
        filter terms
      </label>
      <input
        id="glossary-filter"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="e.g. flux, Thomas, κ"
        className="mb-3 w-full max-w-sm rounded-qt border border-line bg-pane-2 px-2 py-1.5 text-[12px] text-fg outline-none placeholder:text-dim"
      />
      <dl className="m-0 grid gap-x-6 gap-y-2 md:grid-cols-2">
        {shown.map((t) => (
          <div key={t.term} className="rounded-qt border border-line p-2">
            <dt className="text-[12px] font-semibold text-psi-re">{t.term}</dt>
            <dd className="m-0 mt-0.5 text-[12px] leading-relaxed text-muted">{t.def}</dd>
          </div>
        ))}
        {shown.length === 0 ? <p className="text-[12px] text-dim">no term matches</p> : null}
      </dl>
    </>
  );
}

export default function LearnPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Learn · Quantum Tunneling Simulator';
    return () => {
      document.title = prev;
    };
  }, []);
  const toc = [...SECTIONS.map((s) => ({ id: s.id, title: s.title })), { id: 'glossary', title: '16. Glossary' }];
  return (
    <div className="h-full overflow-auto">
      <header className="sticky top-0 z-10 flex h-10 items-center gap-3 border-b border-line bg-bg/95 px-3 backdrop-blur">
        <AppLink href={labHref()} className="inline-flex items-center gap-1 text-[12px] text-muted no-underline hover:text-fg">
          <ArrowLeft size={13} aria-hidden /> lab
        </AppLink>
        <span className="font-semibold text-psi-re">qts</span>
        <span className="text-[11px] text-dim">learn</span>
      </header>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Sections" className="lg:sticky lg:top-14 lg:max-h-[calc(100vh-4rem)] lg:self-start lg:overflow-auto">
          <p className="qt-label mb-2">contents</p>
          <ol className="m-0 flex list-none gap-3 overflow-x-auto p-0 pb-1 lg:flex-col lg:gap-1">
            {toc.map((t) => (
              <li key={t.id} className="shrink-0">
                <a href={`#${t.id}`} className="text-[12px] text-muted no-underline hover:text-psi-re">
                  {t.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <main className="min-w-0 max-w-3xl text-[13px]">
          <h1 className="m-0 text-xl font-semibold text-fg">How quantum tunneling works, and how this simulator computes it</h1>
          <p className="mt-2 text-muted">
            Every idea used in the app, in the order you meet it: the physics first, then the numerical method, then the checks. The live
            demos are interactive; the &ldquo;▶&rdquo; links open the lab already set up for that idea.
          </p>
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="mt-8 scroll-mt-14">
              <h2 id={`${s.id}-h`} className="m-0 border-b border-line pb-1 text-[15px] font-semibold text-psi-re">
                {s.title}
              </h2>
              {s.body}
            </section>
          ))}
          <section id="glossary" aria-labelledby="glossary-h" className="mt-8 scroll-mt-14 pb-16">
            <h2 id="glossary-h" className="m-0 mb-3 border-b border-line pb-1 text-[15px] font-semibold text-psi-re">
              16. Glossary
            </h2>
            <Glossary />
          </section>
        </main>
      </div>
    </div>
  );
}
