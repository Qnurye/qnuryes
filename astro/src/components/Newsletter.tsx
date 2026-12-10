import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2Icon, MailboxIcon } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button.tsx';
import { Checkbox } from '@/components/ui/checkbox.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog.tsx';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer.tsx';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form.tsx';
import { Input } from '@/components/ui/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.tsx';
import { locales, type Messages } from '@/i18n';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils.ts';

export const NEWSLETTER_MESSAGE_KEYS = [
  'footer.click_it',
  'footer.subscribe_newsletter',
  'newsletter.check_button',
  'newsletter.check_inbox',
  'newsletter.close_button',
  'newsletter.consent_description',
  'newsletter.consent_label',
  'newsletter.description',
  'newsletter.email_label',
  'newsletter.email_placeholder',
  'newsletter.error',
  'newsletter.language_label',
  'newsletter.language_placeholder',
  'newsletter.name_label',
  'newsletter.name_placeholder',
  'newsletter.submit_button',
  'newsletter.title',
] as const;

type NewsletterMessageKey = (typeof NEWSLETTER_MESSAGE_KEYS)[number];

export type NewsletterMessages = Messages<NewsletterMessageKey>;

type NewsletterTranslator = (key: NewsletterMessageKey) => string;

const localeOptions = Object.keys(locales) as [keyof typeof locales, ...Array<keyof typeof locales>];

const newsletterSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).optional(),
  locale: z.enum(localeOptions),
  consent: z.boolean().refine((val) => val, {
    message: 'You must accept the terms and conditions',
  }),
});

const NewsletterForm: React.FC<{
  locale: keyof typeof locales;
  t: NewsletterTranslator;
  onSubmit: (value: z.infer<typeof newsletterSchema>) => void;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
}> = ({ locale, t, onSubmit, disabled = false, loading = false, error = false }) => {
  const form = useForm<z.infer<typeof newsletterSchema>>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: {
      email: '',
      name: undefined,
      locale: locale,
      consent: false,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
        <div className="flex flex-wrap gap-2 *:grow sm:flex-row">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('newsletter.email_label')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('newsletter.email_placeholder')} {...field} disabled={disabled} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('newsletter.name_label')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('newsletter.name_placeholder')} {...field} disabled={disabled} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="locale"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('newsletter.language_label')}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={t('newsletter.language_placeholder')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(locales).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="consent"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow">
              <FormControl>
                <Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={disabled} />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>{t('newsletter.consent_label')}</FormLabel>
                <FormDescription>
                  <span dangerouslySetInnerHTML={{ __html: t('newsletter.consent_description') }} />
                </FormDescription>
              </div>
            </FormItem>
          )}
        />
        <FormMessage className={cn('text-destructive', !error && 'hidden')}>{t('newsletter.error')}</FormMessage>
        <Button type="submit" className={cn('w-full', disabled && !loading && 'hidden')} disabled={disabled}>
          {loading ? <Loader2Icon className="animate-spin" /> : t('newsletter.submit_button')}
        </Button>
      </form>
    </Form>
  );
};

const mailWebLinks: Record<string, string> = {
  'gmail.com': 'https://mail.google.com',
  'outlook.com': 'https://outlook.live.com',
  'hotmail.com': 'https://outlook.live.com',
  'yahoo.com': 'https://mail.yahoo.com',
  'icloud.com': 'https://www.icloud.com/mail',
  'aol.com': 'https://mail.aol.com',
  'qq.com': 'https://mail.qq.com',
  'foxmail.com': 'https://mail.qq.com',
  '163.com': 'https://mail.163.com',
  '126.com': 'https://mail.126.com',
  'sohu.com': 'https://mail.sohu.com',
  'sina.com': 'https://mail.sina.com.cn',
  'yandex.com': 'https://mail.yandex.com',
  'zoho.com': 'https://mail.zoho.com',
  'protonmail.com': 'https://protonmail.com',
  'tutanota.com': 'https://tutanota.com',
  'mail.com': 'https://www.mail.com',
  'gmx.com': 'https://www.gmx.com',
  'fastmail.com': 'https://www.fastmail.com',
  'hushmail.com': 'https://www.hushmail.com',
  'mail.ru': 'https://mail.ru',
};

type SpotlightPhase = 'idle' | 'converging' | 'settled';

interface SpotlightPoint {
  x: number;
  y: number;
}

interface SpotlightFrame {
  width: number;
  height: number;
  radius: number;
  centers: SpotlightPoint[];
}

const SPOTLIGHT_DURATION_MS = 1200;
const SPOTLIGHT_SOFT_EDGE = 50;
const SPOTLIGHT_MAX_DPR = 1;
const SPOTLIGHT_VEIL = 'rgba(0, 0, 0, 0.85)';

const easeOutExpo = (t: number): number => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

const lerp = (start: number, end: number, t: number): number => start + (end - start) * t;

const drawSpotlight = (ctx: CanvasRenderingContext2D, { width, height, radius, centers }: SpotlightFrame): void => {
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = SPOTLIGHT_VEIL;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'destination-out';
  const outerRadius = radius + SPOTLIGHT_SOFT_EDGE;
  for (const { x, y } of centers) {
    const cutout = ctx.createRadialGradient(x, y, radius, x, y, outerRadius);
    cutout.addColorStop(0, 'rgba(0, 0, 0, 1)');
    cutout.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cutout;
    ctx.beginPath();
    ctx.arc(x, y, outerRadius, 0, Math.PI * 2);
    ctx.fill();
  }
};

const prepareSpotlightCanvas = (canvas: HTMLCanvasElement): CanvasRenderingContext2D | null => {
  const scale = Math.min(window.devicePixelRatio || 1, SPOTLIGHT_MAX_DPR);
  const width = Math.round(window.innerWidth * scale);
  const height = Math.round(window.innerHeight * scale);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(scale, 0, 0, scale, 0, 0);
  return ctx;
};

const Newsletter: React.FC<{ locale: string; messages: NewsletterMessages }> = ({ locale, messages }) => {
  const t: NewsletterTranslator = (key) => messages[key];
  const [open, setOpen] = useState(false);
  const [formState, setFormState] = useState<'loading' | 'successful' | 'input'>('input');
  const [mailTarget, setMailTarget] = useState<string | null>(null);
  const [isError, setIsError] = useState<boolean>(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 768px)');
    setHydrated(true);
    setIsDesktop(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (!open) {
      setFormState('input');
      setMailTarget(null);
      setIsError(false);
    }
  }, [open]);

  const onSubmit = async (value: z.infer<typeof newsletterSchema>): Promise<void> => {
    trackEvent('newsletter_submit');
    setFormState('loading');

    const response = await fetch(`${import.meta.env.PUBLIC_API_BASE_URL}/subscription`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(value),
    });

    if (!response.ok) {
      setIsError(true);
      trackEvent('newsletter_error', { status: response.status });
      setMailTarget(null);
      setFormState('input');
      return;
    }

    setFormState('successful');
    trackEvent('newsletter_success');
    const email = value.email.split('@')[1];
    if (mailWebLinks[email]) {
      setMailTarget(mailWebLinks[email]);
    }
  };

  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(0);
  const phaseRef = useRef<SpotlightPhase>('idle');

  const setPhase = useCallback((phase: SpotlightPhase) => {
    phaseRef.current = phase;
    const wrap = wrapRef.current;
    if (wrap) {
      wrap.dataset.phase = phase;
      wrap.toggleAttribute('data-glow', phase !== 'idle');
    }
  }, []);

  const stopSpotlight = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
    canvasRef.current?.removeAttribute('data-active');
    setPhase('idle');
  }, [setPhase]);

  const handleMouseEnter = useCallback(() => {
    if (open || phaseRef.current !== 'idle') {
      return;
    }
    if (!window.matchMedia('(hover: hover)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const trigger = triggerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas && prepareSpotlightCanvas(canvas);
    if (!trigger || !canvas || !ctx) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const width = window.innerWidth;
    const height = window.innerHeight;
    const target = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const corners: SpotlightPoint[] = [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: 0, y: height },
      { x: width, y: height },
    ];
    const startRadius = Math.max(width, height);
    const endRadius = Math.max(rect.width, rect.height) / 2 + 12;

    const frameAt = (progress: number): SpotlightFrame => {
      const eased = easeOutExpo(progress);
      return {
        width,
        height,
        radius: lerp(startRadius, endRadius, eased),
        centers: corners.map((corner) => ({ x: lerp(corner.x, target.x, eased), y: lerp(corner.y, target.y, eased) })),
      };
    };

    let startTime = 0;
    const render = (timestamp: number): void => {
      startTime ||= timestamp;
      const progress = Math.min((timestamp - startTime) / SPOTLIGHT_DURATION_MS, 1);
      drawSpotlight(ctx, frameAt(progress));
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(render);
      } else {
        frameRef.current = 0;
        setPhase('settled');
      }
    };

    drawSpotlight(ctx, frameAt(0));
    canvas.toggleAttribute('data-active', true);
    setPhase('converging');
    frameRef.current = requestAnimationFrame(render);
  }, [open, setPhase]);

  const attachCanvas = useCallback((canvas: HTMLCanvasElement | null) => {
    canvasRef.current = canvas;
    if (canvas) {
      prepareSpotlightCanvas(canvas);
    }
  }, []);

  useEffect(() => {
    if (open) {
      stopSpotlight();
    }
  }, [open, stopSpotlight]);

  useEffect(() => stopSpotlight, [stopSpotlight]);

  const trigger = (
    <div ref={wrapRef} className="newsletter-trigger-wrap relative">
      <span className="newsletter-halo" aria-hidden="true" />
      <span className="newsletter-ring" aria-hidden="true" />
      <Button
        ref={triggerRef}
        variant="outline"
        className="newsletter-trigger px-3"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={stopSpotlight}
      >
        <span className="newsletter-icon inline-flex">
          <MailboxIcon />
        </span>
        {t('footer.subscribe_newsletter')}
      </Button>
      <span
        className="click-it-text pointer-events-none absolute top-1/2 left-full z-50 flex items-center gap-1 whitespace-nowrap font-medium text-foreground text-xs"
        aria-hidden="true"
      >
        <span className="click-it-arrow">←</span>
        <span className="click-it-letters">
          {t('footer.click_it')
            .split('')
            .map((char, i) => (
              <span key={i} className="click-it-letter" style={{ animationDelay: `${200 + i * 60}ms` }}>
                {char}
              </span>
            ))}
        </span>
      </span>
    </div>
  );

  const spotlight = hydrated && (
    <canvas ref={attachCanvas} className="newsletter-spotlight" aria-hidden="true" tabIndex={-1} />
  );

  const form = (
    <NewsletterForm
      locale={locale as keyof typeof locales}
      t={t}
      onSubmit={onSubmit}
      disabled={formState !== 'input'}
      loading={formState === 'loading'}
      error={isError}
    />
  );

  const successFooter = (
    <div className={cn('flex flex-col gap-2', formState !== 'successful' && 'hidden')}>
      <span>{t('newsletter.check_inbox')}</span>
      <div className="flex w-full grow flex-wrap justify-end gap-2">
        <Button className={cn('grow', !mailTarget && 'hidden')} asChild>
          <a
            href={mailTarget || '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('newsletter_email_link', { provider: mailTarget || '' })}
          >
            {t('newsletter.check_button')}
          </a>
        </Button>
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <>
        {spotlight}
        <Dialog
          open={open}
          onOpenChange={(value) => {
            if (value) {
              trackEvent('newsletter_open');
            }
            setOpen(value);
          }}
        >
          <DialogTrigger asChild>{trigger}</DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">{t('newsletter.title')}</DialogTitle>
              <DialogDescription className="font-serif">{t('newsletter.description')}</DialogDescription>
            </DialogHeader>
            {form}
            <DialogFooter className={cn(formState !== 'successful' && 'hidden')}>
              {successFooter}
              <DialogClose asChild>
                <Button variant="outline">{t('newsletter.close_button')}</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <>
      {spotlight}
      <Drawer
        open={open}
        onOpenChange={(value) => {
          if (value) {
            trackEvent('newsletter_open');
          }
          setOpen(value);
        }}
        handleOnly
      >
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="p-1 sm:p-2">
          <div className="overflow-y-auto pb-24 sm:pb-16">
            <DrawerHeader>
              <DrawerTitle className="font-serif text-2xl">{t('newsletter.title')}</DrawerTitle>
              <DrawerDescription className="font-serif">{t('newsletter.description')}</DrawerDescription>
            </DrawerHeader>
            {form}
            <DrawerFooter className={cn(formState !== 'successful' && 'hidden')}>
              {successFooter}
              <DrawerClose asChild>
                <Button variant="outline">{t('newsletter.close_button')}</Button>
              </DrawerClose>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default Newsletter;
