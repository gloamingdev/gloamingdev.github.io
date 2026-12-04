import type { Appearance, Variant } from '../data/theme';

const variants = ['dawn', 'rainbow', 'entropy'] as const;
const appearances = ['dark', 'light'] as const;
const runStages = [
  { delay: 420, label: 'Reading the sample…' },
  { delay: 540, label: 'Checking palette tokens…' },
  { delay: 1190, label: 'Checking Rust code…' },
];
const toolLabels = { done: 'Done', running: 'Running', queued: 'Queued' };

function isVariant(value: string | undefined): value is Variant {
  return variants.some((variant) => variant === value);
}

function isAppearance(value: string | undefined): value is Appearance {
  return appearances.some((appearance) => appearance === value);
}

class ThemePreview extends HTMLElement {
  connectedCallback() {
    const files = this.querySelectorAll('[data-current-file]');
    const buttons = this.querySelectorAll('button');
    const announcement = this.querySelector('[data-announcement]');
    const agent = this.querySelector<HTMLElement>('.agent-window');
    const agentStatus = this.querySelector('[data-agent-status]');
    const toolCalls = Array.from(this.querySelectorAll<HTMLElement>('[data-call]'), (call) => ({
      call,
      status: call.querySelector('[data-call-status]'),
    }));
    let variant: Variant = 'dawn';
    let appearance: Appearance = 'dark';
    let visible = false;
    let timer: number | undefined;
    const playedVariants = new Set<Variant>();

    const showStep = (completed: number) => {
      toolCalls.forEach(({ call, status }, index) => {
        const state = index < completed ? 'done' : index === completed ? 'running' : 'queued';
        call.dataset.state = state;
        if (status) status.textContent = toolLabels[state];
      });
      if (agentStatus) agentStatus.textContent = runStages[completed]?.label ?? 'Thinking…';
    };

    const finishRun = () => {
      window.clearTimeout(timer);
      timer = undefined;
      this.removeAttribute('data-running');
      showStep(runStages.length);
    };

    const playVariantOnce = () => {
      if (!visible || playedVariants.has(variant)) return;
      playedVariants.add(variant);
      this.setAttribute('data-running', '');
      const advance = (index: number) => {
        showStep(index);
        if (index < runStages.length) {
          timer = window.setTimeout(() => advance(index + 1), runStages[index].delay);
        } else {
          timer = window.setTimeout(finishRun, 1200);
        }
      };
      advance(0);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.25 && !document.hidden;
      if (visible) playVariantOnce();
      else if (timer !== undefined) finishRun();
    }, { threshold: 0.25 });

    if (agent) observer.observe(agent);

    const onVisibility = () => {
      if (document.hidden) {
        visible = false;
        if (timer !== undefined) finishRun();
      } else if (agent) {
        observer.unobserve(agent);
        observer.observe(agent);
      }
    };

    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof HTMLElement)) return;
      const button = event.target.closest('button');
      if (!button) return;

      const { variant: file, appearance: mode } = button.dataset;
      const changedFile = isVariant(file) && file !== variant;
      if (isVariant(file)) variant = file;
      if (isAppearance(mode)) appearance = mode;

      this.dataset.palette = appearance === 'light' ? `${variant}-light` : variant;
      const filename = `${variant}.rs`;
      for (const label of files) label.textContent = filename;
      for (const control of buttons) {
        const pressed = control.dataset.variant === variant || control.dataset.appearance === appearance;
        control.setAttribute('aria-pressed', String(pressed));
      }
      if (announcement) announcement.textContent = `${filename}, ${appearance} appearance.`;
      if (changedFile) {
        if (timer !== undefined) finishRun();
        playVariantOnce();
      }
    };

    this.addEventListener('click', onClick);
    document.addEventListener('visibilitychange', onVisibility);
    this.cleanup = () => {
      window.clearTimeout(timer);
      observer.disconnect();
      this.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  private cleanup?: () => void;

  disconnectedCallback() {
    this.cleanup?.();
  }
}

if (!customElements.get('theme-preview')) customElements.define('theme-preview', ThemePreview);
