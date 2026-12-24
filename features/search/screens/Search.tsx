import { type SupportedLanguage } from "@/constants/settings";
import { DictionaryProvider } from "@/i18n/context";
import {
  getMarketplaceDictionary,
  NAMESPACE as MARKETPLACE_NAMESPACE,
} from "@/features/marketplace/i18n";
import { getSearchDictionary, NAMESPACE } from "../i18n";
import { SearchContent } from "../ui/SearchContent";
import { PageLayout } from "@/components/Layout";
import { apiLanguage } from "@/i18n/locale";

export async function Search({
  lang,
  query,
}: {
  lang: SupportedLanguage;
  query: string;
}) {
  // The result grid renders domain cards (marketplace/store), which read their
  // labels from the marketplace namespace.
  const [dict, marketplaceDict] = await Promise.all([
    getSearchDictionary(lang),
    getMarketplaceDictionary(lang),
  ]);
  const language = apiLanguage(lang);

  return (
    <DictionaryProvider
      dictionary={{ [NAMESPACE]: dict, [MARKETPLACE_NAMESPACE]: marketplaceDict }}
    >
      <PageLayout width="default">
        <SearchContent key={query} lang={lang} language={language} query={query} />
      </PageLayout>
    </DictionaryProvider>
  );
}
