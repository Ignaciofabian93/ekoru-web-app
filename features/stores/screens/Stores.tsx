import { Suspense } from "react";
import { type SupportedLanguage } from "@/constants/settings";
import { DictionaryProvider } from "@/i18n/context";
import { getStoresDictionary, NAMESPACE } from "../i18n";
import { PageHero } from "@/components/Patterns/PageHero";
import { StoresContent } from "../ui/StoresContent";
import { PageLayout } from "@/components/Layout";
import { apiLanguage } from "@/i18n/locale";

export async function Stores({ lang }: { lang: SupportedLanguage }) {
  const dict = await getStoresDictionary(lang);
  const language = apiLanguage(lang);

  return (
    <DictionaryProvider dictionary={{ [NAMESPACE]: dict }}>
      <PageLayout hero={<PageHero title={dict.page.title} subtitle={dict.page.subtitle} />} width="default">
        {/* The category filter reads useSearchParams, which needs a Suspense
            boundary on a statically rendered page. */}
        <Suspense fallback={null}>
          <StoresContent lang={lang} language={language} />
        </Suspense>
      </PageLayout>
    </DictionaryProvider>
  );
}
