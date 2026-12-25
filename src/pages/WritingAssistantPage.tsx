import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FilePenLine,
  Loader2,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import {
  ACADEMIC_PHRASE_BANK,
  PHRASE_CATEGORIES,
  PHRASE_CATEGORY_LABELS,
  type AcademicPhraseEntry,
  type PhraseCategory,
} from '../data/academicPhraseBank.ts';
import {
  SCIENTIFIC_WRITING_ACTIONS,
  WRITING_ACTION_GROUPS,
  getActionLabel,
} from '../components/assistant/writingAssistantLabels.ts';
import type {
  FavoriteAcademicPhrase,
  PhraseAlternativesResponse,
  ScientificWritingAction,
  ScientificWritingAssistResponse,
  ScientificWritingRevision,
  SupportedLocale,
  WritingDocument,
} from '../types/index.ts';

type AssistantTab = 'assistant' | 'phrases' | 'saved';

const UI_COPY: Record<
  SupportedLocale,
  {
    title: string;
    subtitle: string;
    openStudio: string;
    tabAssistant: string;
    tabPhrases: string;
    tabSaved: string;
    originalLabel: string;
    originalPlaceholder: string;
    actionLabel: string;
    languageLabel: string;
    disciplineLabel: string;
    disciplinePlaceholder: string;
    contextLabel: string;
    contextPlaceholder: string;
    analyzeBtn: string;
    analyzingBtn: string;
    revisedLabel: string;
    explanationLabel: string;
    alternativesLabel: string;
    useAlternative: string;
    caveatLabel: string;
    saveRevision: string;
    savedOk: string;
    sendToStudio: string;
    copyText: string;
    copied: string;
    words: string;
    chars: string;
    emptyResultTitle: string;
    emptyResultBody: string;
    searchPhrasesPlaceholder: string;
    allCategories: string;
    favoritesOnly: string;
    phraseAttribution: string;
    showExample: string;
    hideExample: string;
    exampleLabel: string;
    usageNoteLabel: string;
    getAlternatives: string;
    loadingAlternatives: string;
    useInAssistant: string;
    favorite: string;
    favorited: string;
    noPhrasesFound: string;
    searchSavedPlaceholder: string;
    allActions: string;
    noSavedTitle: string;
    noSavedBody: string;
    edit: string;
    cancel: string;
    update: string;
    deleteTitle: string;
    deleteBody: string;
    deleteBtn: string;
    sendModalTitle: string;
    sendModeAppend: string;
    sendModeCreate: string;
    targetDocLabel: string;
    newDocTitleLabel: string;
    newDocTitlePlaceholder: string;
    confirmSend: string;
    sending: string;
    noDocsWarning: string;
    sentSuccess: string;
    openDoc: string;
    integrityNote: string;
    requiredTextError: string;
  }
> = {
  en: {
    title: 'Scientific Writing Assistant',
    subtitle:
      'Refine academic prose, explore original multilingual phrase templates, and send polished revisions directly to your Writing Studio.',
    openStudio: 'Open Writing Studio',
    tabAssistant: 'Language Assistant',
    tabPhrases: 'Academic Phrase Bank',
    tabSaved: 'Saved Revisions',
    originalLabel: 'Original paragraph or draft',
    originalPlaceholder:
      'Paste or type a paragraph, abstract, title idea, or sentence you want to strengthen…',
    actionLabel: 'Academic writing action',
    languageLabel: 'Working language',
    disciplineLabel: 'Discipline (optional)',
    disciplinePlaceholder: 'e.g., Public Health, Applied Linguistics, Engineering',
    contextLabel: 'Audience or section note (optional)',
    contextPlaceholder: 'e.g., Results section of a quantitative journal article',
    analyzeBtn: 'Analyze & improve text',
    analyzingBtn: 'Analyzing…',
    revisedLabel: 'Editable revised version',
    explanationLabel: 'Explanation of improvements',
    alternativesLabel: 'Alternative formulations',
    useAlternative: 'Use this version',
    caveatLabel: 'Context & academic integrity note',
    saveRevision: 'Save revision',
    savedOk: 'Revision saved to your account.',
    sendToStudio: 'Send to Writing Studio',
    copyText: 'Copy',
    copied: 'Copied',
    words: 'words',
    chars: 'chars',
    emptyResultTitle: 'Ready to review your draft',
    emptyResultBody:
      'Choose any of the 19 academic support actions, enter your text, and receive an editable revision, clear reasoning, and alternative formulations.',
    searchPhrasesPlaceholder: 'Search phrases, examples, or usage notes…',
    allCategories: 'All categories',
    favoritesOnly: 'Favorites',
    phraseAttribution:
      'Original GNEXIA-authored templates. No single phrasing fits every discipline, journal, or study design—adapt placeholders to your verified evidence.',
    showExample: 'View example',
    hideExample: 'Hide example',
    exampleLabel: 'Example in context',
    usageNoteLabel: 'Usage note',
    getAlternatives: 'Alternatives',
    loadingAlternatives: 'Generating…',
    useInAssistant: 'Use in Assistant',
    favorite: 'Save favorite',
    favorited: 'Favorited',
    noPhrasesFound: 'No phrase templates match your current filter.',
    searchSavedPlaceholder: 'Search saved originals, revisions, or notes…',
    allActions: 'All actions',
    noSavedTitle: 'No saved revisions yet',
    noSavedBody:
      'Save helpful improvements from the Language Assistant to revisit, edit, or insert them into your Writing Studio manuscripts.',
    edit: 'Edit',
    cancel: 'Cancel',
    update: 'Save changes',
    deleteTitle: 'Delete saved revision?',
    deleteBody: 'This removes the saved revision from your account. Documents already updated in Writing Studio will not be changed.',
    deleteBtn: 'Delete revision',
    sendModalTitle: 'Send revision to Writing Studio',
    sendModeAppend: 'Append to existing document',
    sendModeCreate: 'Create new draft document',
    targetDocLabel: 'Choose document',
    newDocTitleLabel: 'New document title',
    newDocTitlePlaceholder: 'e.g., Discussion Draft — Revised Paragraph',
    confirmSend: 'Send to Studio',
    sending: 'Sending…',
    noDocsWarning: 'No Writing Studio documents yet — switch to creating a new draft document.',
    sentSuccess: 'Revision sent to Writing Studio.',
    openDoc: 'Open in Writing Studio',
    integrityNote:
      'Suggestions never fabricate citations or statistics. Always verify wording against your actual data and journal guidelines.',
    requiredTextError: 'Please enter at least 5 characters of academic text to analyze.',
  },
  fr: {
    title: 'Assistant de rédaction scientifique',
    subtitle:
      'Perfectionnez votre style académique, explorez une banque de tournures originales multilingues et transférez vos révisions vers le Studio.',
    openStudio: 'Ouvrir le Studio',
    tabAssistant: 'Assistant linguistique',
    tabPhrases: 'Banque de tournures',
    tabSaved: 'Révisions enregistrées',
    originalLabel: 'Paragraphe ou brouillon original',
    originalPlaceholder:
      'Collez ou saisissez un paragraphe, un résumé, une idée de titre ou une phrase à améliorer…',
    actionLabel: 'Action de rédaction académique',
    languageLabel: 'Langue de travail',
    disciplineLabel: 'Discipline (optionnel)',
    disciplinePlaceholder: 'ex. Santé publique, Linguistique appliquée, Ingénierie',
    contextLabel: 'Contexte ou section (optionnel)',
    contextPlaceholder: 'ex. Section Résultats d’un article quantitatif',
    analyzeBtn: 'Analyser et améliorer',
    analyzingBtn: 'Analyse en cours…',
    revisedLabel: 'Version révisée modifiable',
    explanationLabel: 'Explication des améliorations',
    alternativesLabel: 'Formulations alternatives',
    useAlternative: 'Utiliser cette version',
    caveatLabel: 'Note contextuelle et intégrité',
    saveRevision: 'Enregistrer',
    savedOk: 'Révision enregistrée dans votre compte.',
    sendToStudio: 'Envoyer au Studio',
    copyText: 'Copier',
    copied: 'Copié',
    words: 'mots',
    chars: 'caract.',
    emptyResultTitle: 'Prêt à analyser votre texte',
    emptyResultBody:
      'Choisissez l’une des 19 actions académiques, saisissez votre texte et obtenez une version modifiable, une explication claire et des alternatives.',
    searchPhrasesPlaceholder: 'Rechercher une tournure, un exemple ou une note…',
    allCategories: 'Toutes les catégories',
    favoritesOnly: 'Favoris',
    phraseAttribution:
      'Modèles originaux rédigés par GNEXIA. Aucune tournure ne convient à toutes les disciplines : adaptez les crochets à vos données vérifiées.',
    showExample: 'Voir l’exemple',
    hideExample: 'Masquer l’exemple',
    exampleLabel: 'Exemple en contexte',
    usageNoteLabel: 'Conseil d’usage',
    getAlternatives: 'Alternatives',
    loadingAlternatives: 'Génération…',
    useInAssistant: 'Ouvrir dans l’assistant',
    favorite: 'Ajouter aux favoris',
    favorited: 'En favori',
    noPhrasesFound: 'Aucune tournure ne correspond à votre recherche.',
    searchSavedPlaceholder: 'Rechercher dans vos révisions…',
    allActions: 'Toutes les actions',
    noSavedTitle: 'Aucune révision enregistrée',
    noSavedBody:
      'Enregistrez des suggestions depuis l’assistant pour les relire, les modifier ou les insérer dans vos manuscrits du Studio.',
    edit: 'Modifier',
    cancel: 'Annuler',
    update: 'Enregistrer',
    deleteTitle: 'Supprimer cette révision ?',
    deleteBody: 'Cette révision sera retirée de votre compte. Les documents déjà modifiés dans le Studio restent intacts.',
    deleteBtn: 'Supprimer',
    sendModalTitle: 'Envoyer vers le Studio de rédaction',
    sendModeAppend: 'Ajouter à un document existant',
    sendModeCreate: 'Créer un nouveau brouillon',
    targetDocLabel: 'Document cible',
    newDocTitleLabel: 'Titre du nouveau document',
    newDocTitlePlaceholder: 'ex. Brouillon de discussion — Paragraphe révisé',
    confirmSend: 'Envoyer au Studio',
    sending: 'Envoi…',
    noDocsWarning: 'Aucun document existant — créez un nouveau brouillon.',
    sentSuccess: 'Révision envoyée au Studio de rédaction.',
    openDoc: 'Ouvrir dans le Studio',
    integrityNote:
      'L’assistant n’invente ni citations ni statistiques. Vérifiez toujours chaque formulation selon vos résultats et la revue visée.',
    requiredTextError: 'Veuillez saisir au moins 5 caractères de texte académique.',
  },
  ar: {
    title: 'مساعد الكتابة العلمية',
    subtitle:
      'طوّر صياغتك الأكاديمية، وتصفّح بنك العبارات العلمية الأصلية متعددة اللغات، وأرسل تعديلاتك مباشرة إلى استوديو الكتابة.',
    openStudio: 'فتح استوديو الكتابة',
    tabAssistant: 'المساعد اللغوي',
    tabPhrases: 'بنك العبارات الأكاديمية',
    tabSaved: 'المراجعات المحفوظة',
    originalLabel: 'النص أو الفقرة الأصلية',
    originalPlaceholder:
      'ألصق أو اكتب فقرة أو ملخصاً أو عنواناً مقترحاً ترغب في تحسين صياغته العلمية…',
    actionLabel: 'إجراء المساعدة العلمية',
    languageLabel: 'لغة العمل',
    disciplineLabel: 'التخصص العلمي (اختياري)',
    disciplinePlaceholder: 'مثال: الصحة العامة، اللسانيات التطبيقية، الهندسة',
    contextLabel: 'ملاحظة السياق أو القسم (اختياري)',
    contextPlaceholder: 'مثال: قسم النتائج في مقال كمّي محكّم',
    analyzeBtn: 'تحليل وتحسين النص',
    analyzingBtn: 'جارٍ التحليل…',
    revisedLabel: 'النسخة المعدّلة القابلة للتحرير',
    explanationLabel: 'تفسير التحسينات',
    alternativesLabel: 'صياغات بديلة',
    useAlternative: 'اعتماد هذه الصياغة',
    caveatLabel: 'تنبيه السياق والنزاهة العلمية',
    saveRevision: 'حفظ المراجعة',
    savedOk: 'تم حفظ المراجعة في حسابك.',
    sendToStudio: 'إرسال إلى الاستوديو',
    copyText: 'نسخ',
    copied: 'تم النسخ',
    words: 'كلمة',
    chars: 'حرف',
    emptyResultTitle: 'جاهز لمراجعة مسودتك',
    emptyResultBody:
      'اختر أحد إجراءات الدعم العلمي الـ19 وأدخل نصك لتحصل على صياغة قابلة للتعديل مع شرح واضح وبدائل أكاديمية.',
    searchPhrasesPlaceholder: 'ابحث في العبارات والأمثلة وملاحظات الاستخدام…',
    allCategories: 'جميع الفئات',
    favoritesOnly: 'المفضلة',
    phraseAttribution:
      'قوالب أصلية من إعداد GNEXIA. لا تناسب أي صياغة جميع التخصصات أو المجلات؛ عدّل العناصر بين الأقواس بما يطابق أدلتك الموثقة.',
    showExample: 'عرض المثال',
    hideExample: 'إخفاء المثال',
    exampleLabel: 'مثال في السياق',
    usageNoteLabel: 'ملاحظة الاستخدام',
    getAlternatives: 'صياغات بديلة',
    loadingAlternatives: 'جارٍ التوليد…',
    useInAssistant: 'استخدام في المساعد',
    favorite: 'حفظ في المفضلة',
    favorited: 'في المفضلة',
    noPhrasesFound: 'لا توجد عبارات مطابقة لبحثك الحالي.',
    searchSavedPlaceholder: 'ابحث في المراجعات المحفوظة…',
    allActions: 'جميع الإجراءات',
    noSavedTitle: 'لا توجد مراجعات محفوظة بعد',
    noSavedBody:
      'احفظ التحسينات المفيدة من المساعد اللغوي للعودة إليها وتعديلها أو إدراجها في مستنداتك داخل استوديو الكتابة.',
    edit: 'تعديل',
    cancel: 'إلغاء',
    update: 'حفظ التغييرات',
    deleteTitle: 'حذف المراجعة المحفوظة؟',
    deleteBody: 'سيتم حذف هذه المراجعة من حسابك، ولن تتأثر المستندات المحدّثة مسبقاً في الاستوديو.',
    deleteBtn: 'حذف المراجعة',
    sendModalTitle: 'إرسال المراجعة إلى استوديو الكتابة',
    sendModeAppend: 'إلحاق بمستند موجود',
    sendModeCreate: 'إنشاء مسودة جديدة',
    targetDocLabel: 'اختر المستند',
    newDocTitleLabel: 'عنوان المستند الجديد',
    newDocTitlePlaceholder: 'مثال: مسودة المناقشة — فقرة محررة',
    confirmSend: 'إرسال إلى الاستوديو',
    sending: 'جارٍ الإرسال…',
    noDocsWarning: 'لا توجد مستندات بعد — اختر إنشاء مسودة جديدة.',
    sentSuccess: 'تم إرسال المراجعة إلى استوديو الكتابة.',
    openDoc: 'فتح في الاستوديو',
    integrityNote:
      'لا تختلق الاقتراحات مراجع أو إحصاءات. تحقّق دائماً من مطابقة الصياغة لبياناتك وإرشادات المجلة المستهدفة.',
    requiredTextError: 'يرجى إدخال 5 أحرف على الأقل من النص الأكاديمي للتحليل.',
  },
};

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
}

export function WritingAssistantPage() {
  const { locale, dir } = useI18n();
  const navigate = useNavigate();
  const copy = UI_COPY[locale];

  const [activeTab, setActiveTab] = useState<AssistantTab>('assistant');
  const [workingLang, setWorkingLang] = useState<SupportedLocale>(locale);
  const [phraseLang, setPhraseLang] = useState<SupportedLocale>(locale);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; docId?: number } | null>(null);

  // Assistant state
  const [selectedAction, setSelectedAction] = useState<ScientificWritingAction>('formal_tone');
  const [originalText, setOriginalText] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [contextNote, setContextNote] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ScientificWritingAssistResponse | null>(null);
  const [editableRevised, setEditableRevised] = useState('');
  const [savingRevision, setSavingRevision] = useState(false);
  const [activeSavedRevisionId, setActiveSavedRevisionId] = useState<number | null>(null);

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Phrase bank state
  const [phraseQuery, setPhraseQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PhraseCategory | 'all' | 'favorites'>('all');
  const [expandedExamples, setExpandedExamples] = useState<Record<string, boolean>>({});
  const [favorites, setFavorites] = useState<FavoriteAcademicPhrase[]>([]);
  const [favoriteBusyKey, setFavoriteBusyKey] = useState<string | null>(null);
  const [phraseAlts, setPhraseAlts] = useState<Record<string, PhraseAlternativesResponse>>({});
  const [phraseAltLoadingKey, setPhraseAltLoadingKey] = useState<string | null>(null);

  // Saved revisions state
  const [revisions, setRevisions] = useState<ScientificWritingRevision[]>([]);
  const [savedSearch, setSavedSearch] = useState('');
  const [savedActionFilter, setSavedActionFilter] = useState<string>('all');
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [editingRevisionId, setEditingRevisionId] = useState<number | null>(null);
  const [editingRevisedText, setEditingRevisedText] = useState('');
  const [editingContextNote, setEditingContextNote] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ScientificWritingRevision | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Send-to-Studio modal state
  const [studioDocs, setStudioDocs] = useState<WritingDocument[]>([]);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendRevisionId, setSendRevisionId] = useState<number | null>(null);
  const [sendMode, setSendMode] = useState<'append' | 'create'>('append');
  const [targetDocumentId, setTargetDocumentId] = useState<string>('');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [sendingToStudio, setSendingToStudio] = useState(false);

  useEffect(() => {
    setWorkingLang(locale);
    setPhraseLang(locale);
  }, [locale]);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await authenticatedRequest<{ data: FavoriteAcademicPhrase[] }>(
        '/writing-assistant/favorites',
      );
      setFavorites(res.data ?? []);
    } catch {
      // Non-blocking initial load; actions report errors explicitly.
    }
  }, []);

  const loadRevisions = useCallback(async () => {
    setLoadingRevisions(true);
    try {
      const res = await authenticatedRequest<{ data: ScientificWritingRevision[] }>(
        '/writing-assistant/revisions',
      );
      setRevisions(res.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load saved revisions.');
    } finally {
      setLoadingRevisions(false);
    }
  }, []);

  const loadStudioDocs = useCallback(async () => {
    try {
      const res = await authenticatedRequest<{ data: WritingDocument[] }>('/writing/documents');
      const docs = res.data ?? [];
      setStudioDocs(docs);
      if (docs.length > 0 && !targetDocumentId) {
        setTargetDocumentId(String(docs[0]!.id));
      } else if (docs.length === 0) {
        setSendMode('create');
      }
    } catch {
      // Handled gracefully when opening modal.
    }
  }, [targetDocumentId]);

  useEffect(() => {
    void loadFavorites();
    void loadRevisions();
    void loadStudioDocs();
  }, [loadFavorites, loadRevisions, loadStudioDocs]);

  const favoriteKeySet = useMemo(() => new Set(favorites.map((f) => f.phraseKey)), [favorites]);

  const triggerCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setError('Clipboard access was denied. Please copy the text manually.');
    }
  };

  const handleAnalyze = async () => {
    const trimmed = originalText.trim();
    if (trimmed.length < 5) {
      setError(copy.requiredTextError);
      return;
    }

    setError(null);
    setNotice(null);
    setAnalyzing(true);
    try {
      const res = await authenticatedRequest<{ data: ScientificWritingAssistResponse }>(
        '/writing-assistant/revise',
        {
          method: 'POST',
          body: JSON.stringify({
            action: selectedAction,
            text: trimmed,
            language: workingLang,
            discipline: discipline.trim() || undefined,
            contextNote: contextNote.trim() || undefined,
          }),
        },
      );
      setResult(res.data);
      setEditableRevised(res.data.revisedText);
      setActiveSavedRevisionId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze text.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveCurrentRevision = async (): Promise<number | null> => {
    if (!result || !editableRevised.trim()) return null;
    setError(null);
    setSavingRevision(true);
    try {
      if (activeSavedRevisionId) {
        const res = await authenticatedRequest<{ data: ScientificWritingRevision }>(
          `/writing-assistant/revisions/${activeSavedRevisionId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              revisedText: editableRevised.trim(),
              contextNote: contextNote.trim() || null,
            }),
          },
        );
        setRevisions((prev) => prev.map((r) => (r.id === res.data.id ? res.data : r)));
        setNotice({ text: copy.savedOk });
        return res.data.id;
      }

      const res = await authenticatedRequest<{ data: ScientificWritingRevision }>(
        '/writing-assistant/revisions',
        {
          method: 'POST',
          body: JSON.stringify({
            action: result.action,
            language: result.language,
            originalText: result.originalText,
            revisedText: editableRevised.trim(),
            explanation: result.explanation,
            alternatives: result.alternatives,
            contextNote: contextNote.trim() || null,
            modelUsed: result.modelUsed,
          }),
        },
      );
      setActiveSavedRevisionId(res.data.id);
      setRevisions((prev) => [res.data, ...prev]);
      setNotice({ text: copy.savedOk });
      return res.data.id;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save revision.');
      return null;
    } finally {
      setSavingRevision(false);
    }
  };

  const openSendToStudioForCurrent = async () => {
    if (!result || !editableRevised.trim()) return;
    let revId = activeSavedRevisionId;
    if (!revId) {
      revId = await handleSaveCurrentRevision();
    }
    if (!revId) return;
    setSendRevisionId(revId);
    setSendMode(studioDocs.length > 0 ? 'append' : 'create');
    setNewDocTitle(`Revised ${getActionLabel(result.action, locale)}`);
    setSendModalOpen(true);
  };

  const openSendToStudioForSaved = (rev: ScientificWritingRevision) => {
    setSendRevisionId(rev.id);
    setSendMode(studioDocs.length > 0 ? 'append' : 'create');
    if (rev.documentId && studioDocs.some((d) => d.id === rev.documentId)) {
      setTargetDocumentId(String(rev.documentId));
    }
    setNewDocTitle(`Revised ${getActionLabel(rev.action, locale)}`);
    setSendModalOpen(true);
  };

  const handleConfirmSendToStudio = async () => {
    if (!sendRevisionId) return;
    setError(null);
    setSendingToStudio(true);
    try {
      const payload =
        sendMode === 'append' && targetDocumentId
          ? { mode: 'append' as const, targetDocumentId: Number.parseInt(targetDocumentId, 10) }
          : {
              mode: 'create' as const,
              newDocumentTitle: newDocTitle.trim() || 'Revised Academic Draft',
            };

      const res = await authenticatedRequest<{
        data: { documentId: number; documentTitle: string; mode: 'append' | 'create' };
      }>(`/writing-assistant/revisions/${sendRevisionId}/send-to-studio`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setSendModalOpen(false);
      setNotice({ text: `${copy.sentSuccess} (${res.data.documentTitle})`, docId: res.data.documentId });
      await Promise.all([loadRevisions(), loadStudioDocs()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send revision to Writing Studio.');
    } finally {
      setSendingToStudio(false);
    }
  };

  const toggleFavorite = async (entry: AcademicPhraseEntry) => {
    setError(null);
    setFavoriteBusyKey(entry.key);
    const isFav = favoriteKeySet.has(entry.key);
    try {
      if (isFav) {
        await authenticatedRequest(`/writing-assistant/favorites/${encodeURIComponent(entry.key)}`, {
          method: 'DELETE',
        });
        setFavorites((prev) => prev.filter((f) => f.phraseKey !== entry.key));
      } else {
        const res = await authenticatedRequest<{ data: FavoriteAcademicPhrase }>(
          '/writing-assistant/favorites',
          {
            method: 'POST',
            body: JSON.stringify({
              phraseKey: entry.key,
              category: entry.category,
            }),
          },
        );
        setFavorites((prev) => [res.data, ...prev]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update favorite status.');
    } finally {
      setFavoriteBusyKey(null);
    }
  };

  const handleLoadAlternatives = async (entry: AcademicPhraseEntry) => {
    setError(null);
    setPhraseAltLoadingKey(entry.key);
    try {
      const res = await authenticatedRequest<{ data: PhraseAlternativesResponse }>(
        '/writing-assistant/alternatives',
        {
          method: 'POST',
          body: JSON.stringify({
            phraseKey: entry.key,
            phraseText: entry.phrase[phraseLang],
            category: entry.category,
            language: phraseLang,
            discipline: discipline.trim() || undefined,
          }),
        },
      );
      setPhraseAlts((prev) => ({ ...prev, [entry.key]: res.data }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate alternative formulations.');
    } finally {
      setPhraseAltLoadingKey(null);
    }
  };

  const handleUsePhraseInAssistant = (text: string) => {
    setOriginalText(text);
    setWorkingLang(phraseLang);
    setActiveTab('assistant');
    setResult(null);
    setActiveSavedRevisionId(null);
  };

  const filteredPhrases = useMemo(() => {
    const q = phraseQuery.trim().toLowerCase();
    return ACADEMIC_PHRASE_BANK.filter((entry) => {
      if (selectedCategory === 'favorites' && !favoriteKeySet.has(entry.key)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        entry.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        entry.phrase.en,
        entry.phrase.fr,
        entry.phrase.ar,
        entry.example.en,
        entry.example.fr,
        entry.example.ar,
        entry.usageNote.en,
        entry.usageNote.fr,
        entry.usageNote.ar,
        PHRASE_CATEGORY_LABELS[entry.category][phraseLang],
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [phraseQuery, selectedCategory, favoriteKeySet, phraseLang]);

  const filteredRevisions = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    return revisions.filter((rev) => {
      if (savedActionFilter !== 'all' && rev.action !== savedActionFilter) return false;
      if (!q) return true;
      return (
        rev.originalText.toLowerCase().includes(q) ||
        rev.revisedText.toLowerCase().includes(q) ||
        rev.explanation.toLowerCase().includes(q) ||
        (rev.contextNote ?? '').toLowerCase().includes(q)
      );
    });
  }, [revisions, savedSearch, savedActionFilter]);

  const startEditRevision = (rev: ScientificWritingRevision) => {
    setEditingRevisionId(rev.id);
    setEditingRevisedText(rev.revisedText);
    setEditingContextNote(rev.contextNote ?? '');
  };

  const saveEditRevision = async (id: number) => {
    if (!editingRevisedText.trim()) return;
    setError(null);
    setSavingEdit(true);
    try {
      const res = await authenticatedRequest<{ data: ScientificWritingRevision }>(
        `/writing-assistant/revisions/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            revisedText: editingRevisedText.trim(),
            contextNote: editingContextNote.trim() || null,
          }),
        },
      );
      setRevisions((prev) => prev.map((r) => (r.id === id ? res.data : r)));
      setEditingRevisionId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update revision.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await authenticatedRequest(`/writing-assistant/revisions/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setRevisions((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      if (activeSavedRevisionId === deleteTarget.id) {
        setActiveSavedRevisionId(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete revision.');
    } finally {
      setDeleting(false);
    }
  };

  const langOptions = [
    { value: 'en', label: 'English (EN)' },
    { value: 'fr', label: 'Français (FR)' },
    { value: 'ar', label: 'العربية (AR)' },
  ];

  const groupedActions = useMemo(
    () => [
      {
        key: 'language' as const,
        label: WRITING_ACTION_GROUPS.language[locale],
        items: SCIENTIFIC_WRITING_ACTIONS.filter((a) => a.group === 'language'),
      },
      {
        key: 'argumentation' as const,
        label: WRITING_ACTION_GROUPS.argumentation[locale],
        items: SCIENTIFIC_WRITING_ACTIONS.filter((a) => a.group === 'argumentation'),
      },
      {
        key: 'sections' as const,
        label: WRITING_ACTION_GROUPS.sections[locale],
        items: SCIENTIFIC_WRITING_ACTIONS.filter((a) => a.group === 'sections'),
      },
    ],
    [locale],
  );

  return (
    <div dir={dir} className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#DCE3EC] pb-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl space-y-1.5">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#10253F]">
            {copy.title}
          </h1>
          <p className="text-sm leading-relaxed text-[#475569]">{copy.subtitle}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/writing-studio"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#DCE3EC] bg-white px-4 py-2 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75]"
          >
            <FilePenLine className="h-4 w-4 text-[#18A6A6]" />
            <span>{copy.openStudio}</span>
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
      {notice ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#18A6A6]/35 bg-[#E6F6F6] px-4 py-3 text-sm text-[#10253F]">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#0E7C7B]" />
            <span>{notice.text}</span>
          </span>
          <div className="flex items-center gap-3">
            {notice.docId ? (
              <button
                type="button"
                onClick={() => navigate(`/writing-studio?doc=${notice.docId}`)}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#244C75] hover:underline"
              >
                <span>{copy.openDoc}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-medium text-[#475569] hover:text-[#10253F]"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DCE3EC]">
        {(
          [
            { id: 'assistant', label: copy.tabAssistant, count: undefined },
            { id: 'phrases', label: copy.tabPhrases, count: ACADEMIC_PHRASE_BANK.length },
            { id: 'saved', label: copy.tabSaved, count: revisions.length },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-[#18A6A6] text-[#10253F]'
                  : 'border-transparent text-[#64748B] hover:text-[#10253F]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined ? (
                <span className="text-xs tabular-nums text-[#64748B]">({tab.count})</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: LANGUAGE ASSISTANT ==================== */}
      {activeTab === 'assistant' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left column: Input & 19 Actions */}
          <div className="space-y-5 xl:col-span-6">
            <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="assistant-original"
                  className="text-sm font-semibold text-[#10253F]"
                >
                  {copy.originalLabel}
                </label>
                <span className="text-xs tabular-nums text-[#64748B]">
                  {countWords(originalText)} {copy.words} · {originalText.length} {copy.chars}
                </span>
              </div>
              <textarea
                id="assistant-original"
                dir={workingLang === 'ar' ? 'rtl' : 'ltr'}
                value={originalText}
                onChange={(e) => setOriginalText(e.target.value)}
                rows={7}
                placeholder={copy.originalPlaceholder}
                className="w-full rounded-md border border-[#DCE3EC] bg-[#FAFBFD] px-3.5 py-2.5 text-sm leading-relaxed text-[#202B3C] focus:border-[#18A6A6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label={copy.languageLabel}
                  value={workingLang}
                  onChange={(e) => setWorkingLang(e.target.value as SupportedLocale)}
                  options={langOptions}
                />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="assistant-discipline" className="text-sm font-medium text-[#10253F]">
                    {copy.disciplineLabel}
                  </label>
                  <input
                    id="assistant-discipline"
                    type="text"
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    placeholder={copy.disciplinePlaceholder}
                    className="min-h-[42px] rounded-md border border-[#DCE3EC] bg-white px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="assistant-context" className="text-sm font-medium text-[#10253F]">
                  {copy.contextLabel}
                </label>
                <input
                  id="assistant-context"
                  type="text"
                  value={contextNote}
                  onChange={(e) => setContextNote(e.target.value)}
                  placeholder={copy.contextPlaceholder}
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] bg-white px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>

              <p className="text-xs leading-relaxed text-[#64748B]">{copy.integrityNote}</p>

              <div className="flex justify-end">
                <Button onClick={() => void handleAnalyze()} disabled={analyzing}>
                  {analyzing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>{analyzing ? copy.analyzingBtn : copy.analyzeBtn}</span>
                </Button>
              </div>
            </div>

            {/* Grouped 19 Academic Writing Actions */}
            <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#10253F]">{copy.actionLabel}</h2>
                <span className="text-xs tabular-nums text-[#64748B]">19</span>
              </div>
              <div className="space-y-4">
                {groupedActions.map((group) => (
                  <div key={group.key} className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      {group.label}
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {group.items.map((item) => {
                        const selected = selectedAction === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => setSelectedAction(item.value)}
                            className={`rounded-md border px-3 py-2 text-start transition-colors ${
                              selected
                                ? 'border-[#18A6A6] bg-[#E6F6F6]/70 text-[#10253F]'
                                : 'border-[#DCE3EC] bg-white text-[#334155] hover:border-[#94A3B8]'
                            }`}
                          >
                            <div className="text-xs font-semibold">{item.label[locale]}</div>
                            <div className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                              {item.hint[locale]}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: Original vs Editable Revised + Explanation + Alternatives */}
          <div className="space-y-5 xl:col-span-6">
            {!result ? (
              <div className="flex min-h-[380px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] px-6 py-12 text-center">
                <Sparkles className="mb-3 h-7 w-7 text-[#18A6A6]" />
                <h2 className="font-serif text-xl font-semibold text-[#10253F]">
                  {copy.emptyResultTitle}
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64748B]">
                  {copy.emptyResultBody}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Action Summary Header */}
                <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F6] pb-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#0E7C7B]">
                        {getActionLabel(result.action, locale)}
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {result.language.toUpperCase()} · {countWords(editableRevised)} {copy.words}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void triggerCopy(editableRevised, 'revised-main')}
                      >
                        {copiedKey === 'revised-main' ? (
                          <Check className="h-3.5 w-3.5 text-[#0E7C7B]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === 'revised-main' ? copy.copied : copy.copyText}</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={savingRevision}
                        onClick={() => void handleSaveCurrentRevision()}
                      >
                        {savingRevision ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>{copy.saveRevision}</span>
                      </Button>
                      <Button size="sm" onClick={() => void openSendToStudioForCurrent()}>
                        <FilePenLine className="h-3.5 w-3.5" />
                        <span>{copy.sendToStudio}</span>
                      </Button>
                    </div>
                  </div>

                  {/* Original text snapshot */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#64748B]">{copy.originalLabel}</div>
                    <div
                      dir={result.language === 'ar' ? 'rtl' : 'ltr'}
                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm leading-relaxed text-[#475569]"
                    >
                      {result.originalText}
                    </div>
                  </div>

                  {/* Editable Revised Version */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="assistant-revised"
                      className="text-xs font-semibold text-[#10253F]"
                    >
                      {copy.revisedLabel}
                    </label>
                    <textarea
                      id="assistant-revised"
                      dir={result.language === 'ar' ? 'rtl' : 'ltr'}
                      value={editableRevised}
                      onChange={(e) => setEditableRevised(e.target.value)}
                      rows={6}
                      className="w-full rounded-md border border-[#18A6A6]/60 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#10253F] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                    />
                  </div>

                  {/* Explanation */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#10253F]">
                      {copy.explanationLabel}
                    </div>
                    <p
                      dir={result.language === 'ar' ? 'rtl' : 'ltr'}
                      className="text-sm leading-relaxed text-[#334155]"
                    >
                      {result.explanation}
                    </p>
                  </div>

                  {/* Context Caveat */}
                  <div className="rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs leading-relaxed text-[#475569]">
                    <span className="font-semibold text-[#10253F]">{copy.caveatLabel}: </span>
                    {result.contextCaveat}
                  </div>
                </div>

                {/* Alternative Formulations */}
                {result.alternatives.length > 0 ? (
                  <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-[#10253F]">
                      {copy.alternativesLabel}
                    </h3>
                    <div className="space-y-2.5">
                      {result.alternatives.map((alt, idx) => (
                        <div
                          key={`${idx}-${alt.slice(0, 20)}`}
                          className="rounded-md border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 space-y-2"
                        >
                          <p
                            dir={result.language === 'ar' ? 'rtl' : 'ltr'}
                            className="text-sm leading-relaxed text-[#202B3C]"
                          >
                            {alt}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <button
                              type="button"
                              onClick={() => setEditableRevised(alt)}
                              className="font-semibold text-[#244C75] hover:underline"
                            >
                              {copy.useAlternative}
                            </button>
                            <button
                              type="button"
                              onClick={() => void triggerCopy(alt, `alt-${idx}`)}
                              className="inline-flex items-center gap-1 text-[#475569] hover:text-[#10253F]"
                            >
                              {copiedKey === `alt-${idx}` ? (
                                <Check className="h-3 w-3 text-[#0E7C7B]" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>{copiedKey === `alt-${idx}` ? copy.copied : copy.copyText}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* ==================== TAB 2: ACADEMIC PHRASE BANK ==================== */}
      {activeTab === 'phrases' ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="flex-1 flex flex-col gap-1.5">
                <label htmlFor="phrase-search" className="text-sm font-medium text-[#10253F]">
                  Search
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] start-3" />
                  <input
                    id="phrase-search"
                    type="search"
                    value={phraseQuery}
                    onChange={(e) => setPhraseQuery(e.target.value)}
                    placeholder={copy.searchPhrasesPlaceholder}
                    className="min-h-[42px] w-full rounded-md border border-[#DCE3EC] bg-white py-2 text-sm text-[#202B3C] ps-9 pe-3 focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                  />
                </div>
              </div>
              <div className="w-full md:w-48">
                <Select
                  label={copy.languageLabel}
                  value={phraseLang}
                  onChange={(e) => setPhraseLang(e.target.value as SupportedLocale)}
                  options={langOptions}
                />
              </div>
            </div>

            {/* Category Filters (all 12 + All + Favorites) */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'border-[#10253F] bg-[#10253F] text-white'
                    : 'border-[#DCE3EC] bg-white text-[#334155] hover:border-[#94A3B8]'
                }`}
              >
                {copy.allCategories} ({ACADEMIC_PHRASE_BANK.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('favorites')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === 'favorites'
                    ? 'border-[#18A6A6] bg-[#18A6A6] text-white'
                    : 'border-[#DCE3EC] bg-white text-[#334155] hover:border-[#94A3B8]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>
                  {copy.favoritesOnly} ({favorites.length})
                </span>
              </button>
              {PHRASE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'border-[#244C75] bg-[#244C75] text-white'
                      : 'border-[#DCE3EC] bg-white text-[#334155] hover:border-[#94A3B8]'
                  }`}
                >
                  {PHRASE_CATEGORY_LABELS[cat][phraseLang]}
                </button>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-[#64748B]">{copy.phraseAttribution}</p>
          </div>

          {filteredPhrases.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] p-10 text-center text-sm text-[#64748B]">
              {copy.noPhrasesFound}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredPhrases.map((entry) => {
                const isFav = favoriteKeySet.has(entry.key);
                const isExpanded = Boolean(expandedExamples[entry.key]);
                const altData = phraseAlts[entry.key];
                const altLoading = phraseAltLoadingKey === entry.key;

                return (
                  <div
                    key={entry.key}
                    className="flex flex-col rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-xs font-semibold text-[#244C75]">
                        {PHRASE_CATEGORY_LABELS[entry.category][phraseLang]}
                      </span>
                      <button
                        type="button"
                        disabled={favoriteBusyKey === entry.key}
                        onClick={() => void toggleFavorite(entry)}
                        aria-label={isFav ? copy.favorited : copy.favorite}
                        className={`inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                          isFav ? 'text-[#0E7C7B]' : 'text-[#64748B] hover:text-[#10253F]'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                        <span>{isFav ? copy.favorited : copy.favorite}</span>
                      </button>
                    </div>

                    <p
                      dir={phraseLang === 'ar' ? 'rtl' : 'ltr'}
                      className="text-sm font-medium leading-relaxed text-[#10253F]"
                    >
                      {entry.phrase[phraseLang]}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void triggerCopy(entry.phrase[phraseLang], `p-${entry.key}`)}
                      >
                        {copiedKey === `p-${entry.key}` ? (
                          <Check className="h-3.5 w-3.5 text-[#0E7C7B]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === `p-${entry.key}` ? copy.copied : copy.copyText}</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setExpandedExamples((prev) => ({
                            ...prev,
                            [entry.key]: !prev[entry.key],
                          }))
                        }
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        <span>{isExpanded ? copy.hideExample : copy.showExample}</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={altLoading}
                        onClick={() => void handleLoadAlternatives(entry)}
                      >
                        {altLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-[#18A6A6]" />
                        )}
                        <span>{altLoading ? copy.loadingAlternatives : copy.getAlternatives}</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleUsePhraseInAssistant(entry.phrase[phraseLang])}
                      >
                        <span>{copy.useInAssistant}</span>
                      </Button>
                    </div>

                    {isExpanded ? (
                      <div
                        dir={phraseLang === 'ar' ? 'rtl' : 'ltr'}
                        className="rounded-md border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 space-y-2 text-xs leading-relaxed"
                      >
                        <div>
                          <span className="font-semibold text-[#10253F]">{copy.exampleLabel}: </span>
                          <span className="text-[#334155]">{entry.example[phraseLang]}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#10253F]">{copy.usageNoteLabel}: </span>
                          <span className="text-[#475569]">{entry.usageNote[phraseLang]}</span>
                        </div>
                      </div>
                    ) : null}

                    {altData ? (
                      <div
                        dir={phraseLang === 'ar' ? 'rtl' : 'ltr'}
                        className="rounded-md border border-[#18A6A6]/30 bg-[#E6F6F6]/40 p-3.5 space-y-2"
                      >
                        <div className="text-xs font-semibold text-[#10253F]">
                          {copy.alternativesLabel}
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#202B3C]">
                          {altData.alternatives.map((alt, i) => (
                            <li key={`${entry.key}-alt-${i}`} className="flex items-start justify-between gap-2">
                              <span className="leading-relaxed">• {alt}</span>
                              <button
                                type="button"
                                onClick={() => void triggerCopy(alt, `pa-${entry.key}-${i}`)}
                                className="shrink-0 text-[#244C75] hover:underline"
                              >
                                {copiedKey === `pa-${entry.key}-${i}` ? copy.copied : copy.copyText}
                              </button>
                            </li>
                          ))}
                        </ul>
                        <p className="text-[11px] leading-relaxed text-[#475569]">
                          {altData.contextNote}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* ==================== TAB 3: SAVED REVISIONS ==================== */}
      {activeTab === 'saved' ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 flex flex-col gap-3 md:flex-row md:items-end">
            <div className="flex-1 flex flex-col gap-1.5">
              <label htmlFor="saved-search" className="text-sm font-medium text-[#10253F]">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] start-3" />
                <input
                  id="saved-search"
                  type="search"
                  value={savedSearch}
                  onChange={(e) => setSavedSearch(e.target.value)}
                  placeholder={copy.searchSavedPlaceholder}
                  className="min-h-[42px] w-full rounded-md border border-[#DCE3EC] bg-white py-2 text-sm text-[#202B3C] ps-9 pe-3 focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
            </div>
            <div className="w-full md:w-64">
              <Select
                label={copy.actionLabel}
                value={savedActionFilter}
                onChange={(e) => setSavedActionFilter(e.target.value)}
                options={[
                  { value: 'all', label: copy.allActions },
                  ...SCIENTIFIC_WRITING_ACTIONS.map((a) => ({
                    value: a.value,
                    label: a.label[locale],
                  })),
                ]}
              />
            </div>
          </div>

          {loadingRevisions ? (
            <div className="flex items-center justify-center py-12 text-[#64748B]">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : filteredRevisions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] p-12 text-center">
              <h3 className="font-serif text-lg font-semibold text-[#10253F]">
                {copy.noSavedTitle}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#64748B]">{copy.noSavedBody}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRevisions.map((rev) => {
                const isEditing = editingRevisionId === rev.id;
                return (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F6] pb-3">
                      <div className="text-xs text-[#64748B]">
                        <span className="font-semibold text-[#0E7C7B]">
                          {getActionLabel(rev.action, locale)}
                        </span>
                        <span> · {rev.language.toUpperCase()}</span>
                        {rev.documentTitle ? <span> · {rev.documentTitle}</span> : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {!isEditing ? (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void triggerCopy(rev.revisedText, `sr-${rev.id}`)}
                            >
                              {copiedKey === `sr-${rev.id}` ? (
                                <Check className="h-3.5 w-3.5 text-[#0E7C7B]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>{copiedKey === `sr-${rev.id}` ? copy.copied : copy.copyText}</span>
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => startEditRevision(rev)}>
                              {copy.edit}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openSendToStudioForSaved(rev)}
                            >
                              <FilePenLine className="h-3.5 w-3.5" />
                              <span>{copy.sendToStudio}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTarget(rev)}
                              aria-label={copy.deleteBtn}
                            >
                              <Trash2 className="h-4 w-4 text-[#B91C1C]" />
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div
                      dir={rev.language === 'ar' ? 'rtl' : 'ltr'}
                      className="text-xs leading-relaxed text-[#64748B]"
                    >
                      <span className="font-semibold">{copy.originalLabel}: </span>
                      {rev.originalText}
                    </div>

                    {isEditing ? (
                      <div className="space-y-3">
                        <textarea
                          dir={rev.language === 'ar' ? 'rtl' : 'ltr'}
                          rows={5}
                          value={editingRevisedText}
                          onChange={(e) => setEditingRevisedText(e.target.value)}
                          className="w-full rounded-md border border-[#18A6A6]/60 px-3.5 py-2.5 text-sm leading-relaxed text-[#10253F] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                        />
                        <input
                          type="text"
                          value={editingContextNote}
                          onChange={(e) => setEditingContextNote(e.target.value)}
                          placeholder={copy.contextPlaceholder}
                          className="min-h-[40px] w-full rounded-md border border-[#DCE3EC] px-3 py-2 text-sm text-[#202B3C]"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingRevisionId(null)}
                          >
                            {copy.cancel}
                          </Button>
                          <Button
                            size="sm"
                            disabled={savingEdit}
                            onClick={() => void saveEditRevision(rev.id)}
                          >
                            {savingEdit ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                            <span>{copy.update}</span>
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p
                          dir={rev.language === 'ar' ? 'rtl' : 'ltr'}
                          className="text-sm leading-relaxed text-[#10253F]"
                        >
                          {rev.revisedText}
                        </p>
                        <p
                          dir={rev.language === 'ar' ? 'rtl' : 'ltr'}
                          className="text-xs leading-relaxed text-[#475569]"
                        >
                          {rev.explanation}
                        </p>
                        {rev.contextNote ? (
                          <p className="text-xs text-[#64748B]">{rev.contextNote}</p>
                        ) : null}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Send to Writing Studio Modal */}
      {sendModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="send-studio-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253F]/45 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[#DCE3EC] bg-white p-6 shadow-xl space-y-4">
            <h2 id="send-studio-title" className="font-serif text-xl font-semibold text-[#10253F]">
              {copy.sendModalTitle}
            </h2>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSendMode('append')}
                disabled={studioDocs.length === 0}
                className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  sendMode === 'append'
                    ? 'border-[#18A6A6] bg-[#E6F6F6] text-[#10253F]'
                    : 'border-[#DCE3EC] bg-white text-[#475569]'
                } disabled:opacity-50`}
              >
                {copy.sendModeAppend}
              </button>
              <button
                type="button"
                onClick={() => setSendMode('create')}
                className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  sendMode === 'create'
                    ? 'border-[#18A6A6] bg-[#E6F6F6] text-[#10253F]'
                    : 'border-[#DCE3EC] bg-white text-[#475569]'
                }`}
              >
                {copy.sendModeCreate}
              </button>
            </div>

            {sendMode === 'append' ? (
              studioDocs.length === 0 ? (
                <p className="text-xs text-[#64748B]">{copy.noDocsWarning}</p>
              ) : (
                <Select
                  label={copy.targetDocLabel}
                  value={targetDocumentId}
                  onChange={(e) => setTargetDocumentId(e.target.value)}
                  options={studioDocs.map((d) => ({
                    value: String(d.id),
                    label: `${d.title} (${d.wordCount} ${copy.words})`,
                  }))}
                />
              )
            ) : (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-studio-title" className="text-sm font-medium text-[#10253F]">
                  {copy.newDocTitleLabel}
                </label>
                <input
                  id="new-studio-title"
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder={copy.newDocTitlePlaceholder}
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setSendModalOpen(false)}>
                {copy.cancel}
              </Button>
              <Button
                disabled={sendingToStudio || (sendMode === 'append' && !targetDocumentId)}
                onClick={() => void handleConfirmSendToStudio()}
              >
                {sendingToStudio ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>{sendingToStudio ? copy.sending : copy.confirmSend}</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={copy.deleteTitle}
        description={copy.deleteBody}
        confirmLabel={copy.deleteBtn}
        cancelLabel={copy.cancel}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
