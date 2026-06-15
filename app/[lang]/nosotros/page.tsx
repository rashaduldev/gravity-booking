import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t, tList, tValue } from "@/lib/i18n/t";
import { getMarketingTenant } from "@/lib/marketing/tenant";
import { listMarketingTeam } from "@/lib/marketing/content";
import { PHOTOS, type ImageSrc } from "@/lib/marketing/photos";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { HeroFullwidth } from "@/components/marketing/blocks/hero-fullwidth";
import { AboutSplit } from "@/components/marketing/blocks/about-split";
import { Timeline } from "@/components/marketing/blocks/timeline";
import { TeamGrid, type TeamGridMember } from "@/components/marketing/blocks/team-grid";
import { ValuesGrid } from "@/components/marketing/blocks/values-grid";
import { StatsStrip } from "@/components/marketing/blocks/stats-strip";
import { CtaBand } from "@/components/marketing/blocks/cta-band";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: t(dict, "about.meta.title"),
    description: t(dict, "about.meta.description"),
  };
}

const FALLBACK_TEAM_ORDER = ["andres-vega", "maria-torres", "diego-paredes", "camila-reyes"] as const;
const FALLBACK_PHOTOS: Record<string, ImageSrc> = {
  "andres-vega": PHOTOS.teamAndres,
  "maria-torres": PHOTOS.teamMaria,
  "diego-paredes": PHOTOS.teamDiego,
  "camila-reyes": PHOTOS.teamCamila,
};

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  const tenant = await getMarketingTenant();
  const teamCms = tenant ? await listMarketingTeam(tenant.id) : [];

  const members: TeamGridMember[] = teamCms.length
    ? teamCms
    : (FALLBACK_TEAM_ORDER.map((id) => {
        const member = tValue<{ name: string; role: string; bio: string }>(
          dict,
          `about.members.${id}`,
        );
        if (!member) return null;
        const m: TeamGridMember = {
          id,
          name: member.name,
          role: member.role,
          bio: member.bio,
          photoUrl: FALLBACK_PHOTOS[id] ?? null,
          initials: initialsFromName(member.name),
        };
        return m;
      }).filter((m): m is TeamGridMember => m !== null));

  const timeline = tList(dict, "about.timeline.items") as unknown as {
    year: string;
    title: string;
    body: string;
  }[];

  const values = tList(dict, "about.values.items") as unknown as {
    title: string;
    body: string;
  }[];

  const stats = tList(dict, "home.stats.items") as unknown as {
    value: number;
    label: string;
  }[];

  return (
    <>
      <HeroFullwidth
        image={PHOTOS.quitoHeroBg}
        imageAlt={t(dict, "about.hero.title")}
        eyebrow={t(dict, "about.hero.eyebrow")}
        title={t(dict, "about.hero.title")}
        subtitle={t(dict, "about.hero.subtitle")}
        height="default"
      />

      <Section size="default">
        <Container size="wide">
          <AboutSplit
            image={PHOTOS.andesToAmazon}
            imageAlt={t(dict, "about.mission.title")}
            eyebrow={t(dict, "about.mission.title")}
            title={t(dict, "about.mission.title")}
            paragraphs={[t(dict, "about.mission.body")]}
          />
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <AboutSplit
            image={PHOTOS.fullEcuadorEnduro}
            imageAlt={t(dict, "about.vision.title")}
            eyebrow={t(dict, "about.vision.title")}
            title={t(dict, "about.vision.title")}
            paragraphs={[t(dict, "about.vision.body")]}
            reverse
          />
        </Container>
      </Section>

      <Section size="sm">
        <Container size="wide">
          <StatsStrip title={t(dict, "home.stats.title")} items={stats} />
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "about.timeline.eyebrow")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text">
              {t(dict, "about.timeline.title")}
            </h2>
            <p className="mt-4 text-muted">{t(dict, "about.timeline.subtitle")}</p>
          </div>
          <Timeline items={timeline} />
        </Container>
      </Section>

      <Section size="default">
        <Container size="wide">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "about.team.eyebrow")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text">
              {t(dict, "about.team.title")}
            </h2>
            <p className="mt-4 text-muted">{t(dict, "about.team.subtitle")}</p>
          </div>
          <TeamGrid members={members} />
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "about.values.eyebrow")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text">
              {t(dict, "about.values.title")}
            </h2>
            <p className="mt-4 text-muted">{t(dict, "about.values.subtitle")}</p>
          </div>
          <ValuesGrid items={values} />
        </Container>
      </Section>

      <CtaBand
        image={PHOTOS.quitoHeroBg}
        imageAlt=""
        title={t(dict, "about.cta.title")}
        body={t(dict, "about.cta.body")}
        primaryCta={{ label: t(dict, "about.cta.primary"), href: `/${lang}/servicios` }}
        secondaryCta={{
          label: t(dict, "common.cta.whatsappShort"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />
    </>
  );
}
