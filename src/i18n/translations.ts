import type { SupportedLocale } from '../types/index.ts';

export interface TranslationDictionary {
  brand: {
    name: string;
    identity: string;
    concept: string;
    slogan: string;
  };
  nav: {
    about: string;
    features: string;
    pricing: string;
    contact: string;
    privacy: string;
    terms: string;
    getStarted: string;
    exploreFeatures: string;
    lifecycle: string;
    audience: string;
    architecture: string;
    workspace: string;
    enterWorkspace: string;
    backToHome: string;
    signIn: string;
    signOut: string;
    collapseSidebar: string;
    expandSidebar: string;
    groups: {
      overview: string;
      research: string;
      writing: string;
      publication: string;
      institution: string;
    };
    items: {
      dashboard: string;
      projects: string;
      topicDiscovery: string;
      researchGap: string;
      methodology: string;
      literatureReview: string;
      literatureReviewWorkspace: string;
      readingLibrary: string;
      manuscriptEditor: string;
      documents: string;
      citations: string;
      academicMentor: string;
      peerReview: string;
      journalPrep: string;
      supervision: string;
      aiAssistant: string;
      notifications: string;
      admin: string;
      settings: string;
    };
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    imageAlt: string;
    pillars: {
      discover: { title: string; detail: string };
      analyse: { title: string; detail: string };
      write: { title: string; detail: string };
      publish: { title: string; detail: string };
    };
  };
  lifecycle: {
    eyebrow: string;
    title: string;
    subtitle: string;
    stages: {
      discover: { index: string; title: string; summary: string; output: string };
      analyse: { index: string; title: string; summary: string; output: string };
      write: { index: string; title: string; summary: string; output: string };
      publish: { index: string; title: string; summary: string; output: string };
    };
    mediaOneAlt: string;
    mediaTwoAlt: string;
  };
  audience: {
    eyebrow: string;
    title: string;
    subtitle: string;
    groups: {
      undergraduate: { title: string; description: string };
      masters: { title: string; description: string };
      phd: { title: string; description: string };
      researcher: { title: string; description: string };
      supervisor: { title: string; description: string };
      institution: { title: string; description: string };
    };
    campusAlt: string;
  };
  architecture: {
    eyebrow: string;
    title: string;
    subtitle: string;
    layers: {
      frontend: { title: string; detail: string };
      backend: { title: string; detail: string };
      database: { title: string; detail: string };
      ai: { title: string; detail: string };
      auth: { title: string; detail: string };
      i18n: { title: string; detail: string };
    };
    designTokensTitle: string;
    designTokensSubtitle: string;
  };
  inquiry: {
    eyebrow: string;
    title: string;
    subtitle: string;
    fullName: string;
    fullNamePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    institution: string;
    institutionPlaceholder: string;
    role: string;
    message: string;
    messagePlaceholder: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    errorFallback: string;
  };
  workspace: {
    breadcrumbRoot: string;
    overviewTitle: string;
    overviewSubtitle: string;
    signInPromptTitle: string;
    signInPromptBody: string;
    signInButton: string;
    projectsHeading: string;
    newProject: string;
    projectTitleLabel: string;
    projectTitlePlaceholder: string;
    disciplineLabel: string;
    disciplinePlaceholder: string;
    stageLabel: string;
    questionLabel: string;
    questionPlaceholder: string;
    createProject: string;
    creatingProject: string;
    cancel: string;
    deleteProject: string;
    emptyProjectsTitle: string;
    emptyProjectsBody: string;
    moduleFoundationNotice: string;
    modulePlannedScope: string;
    returnToOverview: string;
    loading: string;
  };
  roles: {
    undergraduate: string;
    masters: string;
    phd: string;
    researcher: string;
    supervisor: string;
    institution: string;
  };
  stages: {
    discover: string;
    analyse: string;
    write: string;
    publish: string;
  };
  footer: {
    description: string;
    platformHeading: string;
    lifecycleHeading: string;
    languagesHeading: string;
    copyright: string;
  };
  errors: {
    boundaryTitle: string;
    boundaryMessage: string;
    retry: string;
    notFoundTitle: string;
    notFoundMessage: string;
  };
}

export const translations: Record<SupportedLocale, TranslationDictionary> = {
  en: {
    brand: {
      name: 'GNEXIA',
      identity: 'English Scientific Research & Academic Mentor',
      concept: 'Discover · Analyse · Write · Publish',
      slogan: 'Navigate Knowledge. Advance Research.',
    },
    nav: {
      about: 'About',
      features: 'Features',
      pricing: 'Pricing',
      contact: 'Contact',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      getStarted: 'Get Started',
      exploreFeatures: 'Explore Features',
      lifecycle: 'Lifecycle',
      audience: 'Audience',
      architecture: 'Architecture',
      workspace: 'Workspace',
      enterWorkspace: 'Enter Workspace',
      backToHome: 'Back to Home',
      signIn: 'Sign in with Google',
      signOut: 'Sign out',
      collapseSidebar: 'Collapse navigation',
      expandSidebar: 'Expand navigation',
      groups: {
        overview: 'Overview',
        research: 'Discovery & Analysis',
        writing: 'Academic Writing',
        publication: 'Review & Publication',
        institution: 'Supervision & System',
      },
      items: {
        dashboard: 'Dashboard',
        projects: 'Research Projects',
        topicDiscovery: 'Topic Discovery',
        researchGap: 'Research Gap Finder',
        methodology: 'Methodology Assistant',
        literatureReview: 'Literature Discovery',
        literatureReviewWorkspace: 'Literature Review',
        readingLibrary: 'Reading Library',
        manuscriptEditor: 'Writing Studio',
        documents: 'Documents & Exports',
        citations: 'References & Citations',
        academicMentor: 'Writing Assistant',
        peerReview: 'Manuscript Checker',
        journalPrep: 'Journal Finder',
        supervision: 'Supervision Cohorts',
        aiAssistant: 'AI Research Assistant',
        notifications: 'Notifications',
        admin: 'Admin Console',
        settings: 'Account & Language',
      },
    },
    hero: {
      eyebrow: 'English Scientific Research & Academic Mentor',
      title: 'Navigate knowledge from first question to published manuscript.',
      subtitle:
        'GNEXIA provides a structured research environment for students, scholars, and universities—uniting literature discovery, rigorous analysis, scientific writing, and publication readiness under one modular platform.',
      primaryCta: 'Enter Workspace',
      secondaryCta: 'Explore the Architecture',
      imageAlt: 'Contemporary university research library reading hall bathed in daylight',
      pillars: {
        discover: { title: 'Discover', detail: 'Frame defensible research questions' },
        analyse: { title: 'Analyse', detail: 'Synthesize peer-reviewed literature' },
        write: { title: 'Write', detail: 'Draft clear scientific prose' },
        publish: { title: 'Publish', detail: 'Prepare journal-ready manuscripts' },
      },
    },
    lifecycle: {
      eyebrow: 'Research Lifecycle',
      title: 'Four disciplined stages designed around real scholarly workflows.',
      subtitle:
        'Every module in GNEXIA maps to a concrete phase of academic output, maintaining traceable references and structured revisions inside a single relational workspace.',
      stages: {
        discover: {
          index: '01. Discover',
          title: 'Research Scoping & Topic Formulation',
          summary:
            'Clarify scope, identify gaps in existing scholarship, and establish testable research questions before committing months to fieldwork or drafting.',
          output: 'Deliverable: Structured Research Brief & Search Protocol',
        },
        analyse: {
          index: '02. Analyse',
          title: 'Literature Synthesis & Evidence Mapping',
          summary:
            'Organize peer-reviewed sources, compare methodological approaches, and build transparent synthesis matrices backed by persistent records.',
          output: 'Deliverable: Annotated Corpus & Synthesis Matrix',
        },
        write: {
          index: '03. Write',
          title: 'Scientific Drafting & Academic Mentoring',
          summary:
            'Structure IMRaD sections, sharpen argument coherence, refine academic English style, and manage citations cleanly without losing authorial voice.',
          output: 'Deliverable: Versioned Manuscript & Formatted Bibliography',
        },
        publish: {
          index: '04. Publish',
          title: 'Quality Verification & Journal Preparation',
          summary:
            'Check structural completeness, reviewer response logs, ethical disclosures, and publisher formatting requirements prior to submission.',
          output: 'Deliverable: Submission-Ready Package & Cover Letter',
        },
      },
      mediaOneAlt: 'Open scientific monographs and notebook on a calm stone study desk',
      mediaTwoAlt: 'Sunlit academic writing studio with stacked bound thesis proofs',
    },
    audience: {
      eyebrow: 'Who It Serves',
      title: 'Built for every tier of the academic community.',
      subtitle:
        'From an undergraduate capstone to multi-lab institutional programs, permissions and workflows scale cleanly around academic roles.',
      groups: {
        undergraduate: {
          title: 'Undergraduate Students',
          description: 'Guided structure for capstone theses, methodology selection, and foundational academic writing.',
        },
        masters: {
          title: "Master's Students",
          description: 'Systematic literature synthesis, citation hygiene, and milestone tracking toward dissertation defense.',
        },
        phd: {
          title: 'PhD Candidates',
          description: 'Multi-year corpus management, multi-chapter coherence, and preparation for peer-reviewed journals.',
        },
        researcher: {
          title: 'University Researchers',
          description: 'Collaborative manuscript drafting, journal requirement checks, and reproducible evidence records.',
        },
        supervisor: {
          title: 'Academic Supervisors',
          description: 'Clear oversight of advisee milestones, structured feedback threads, and draft progression tracking.',
        },
        institution: {
          title: 'Universities & Institutes',
          description: 'Centralized role governance, multilingual deployment (EN, FR, AR), and institutional reporting.',
        },
      },
      campusAlt: 'Contemporary European university research courtyard with limestone colonnades and glass pavilion at dusk',
    },
    architecture: {
      eyebrow: 'Technical Foundation',
      title: 'A modular monolithic architecture ready to scale.',
      subtitle:
        'Prompt 1 establishes the production foundation: typed API contracts, PostgreSQL relational persistence, server-side Gemini integration, Firebase Authentication, and full EN/FR/AR RTL support.',
      layers: {
        frontend: {
          title: 'React + TypeScript + Tailwind',
          detail: 'Modular UI primitives, centralized navigation configuration, client routing, and React error boundaries.',
        },
        backend: {
          title: 'Node.js & Express REST API',
          detail: 'Layered routes, Zod request validation, middleware auth verification, and centralized error handling.',
        },
        database: {
          title: 'PostgreSQL + Drizzle ORM',
          detail: 'Relational schema for users, research projects, and institutional inquiries via structured connection pooling.',
        },
        ai: {
          title: 'Server-Side Gemini Service',
          detail: 'All AI calls run exclusively on the backend through a dedicated service wrapper; keys never reach the browser.',
        },
        auth: {
          title: 'Authentication & Roles',
          detail: 'Firebase Google Sign-In on the client paired with cryptographic ID token verification on every protected route.',
        },
        i18n: {
          title: 'Multilingual & Full RTL',
          detail: 'English default with French and Arabic dictionaries; switches document direction and typography dynamically.',
        },
      },
      designTokensTitle: 'GNEXIA Design System Palette',
      designTokensSubtitle: 'Core visual identity tokens verified across light surfaces and high-contrast navigation.',
    },
    inquiry: {
      eyebrow: 'Institutional Inquiries',
      title: 'Connect with the GNEXIA architecture team.',
      subtitle:
        'Submit a faculty, supervisor, or institutional inquiry. Submissions are validated with Zod and persisted directly in PostgreSQL.',
      fullName: 'Full name',
      fullNamePlaceholder: 'Dr. Claire Moreau',
      email: 'Institutional email',
      emailPlaceholder: 'name@university.edu',
      institution: 'University or research institute',
      institutionPlaceholder: 'École Polytechnique / Faculty of Sciences',
      role: 'Academic role',
      message: 'Research or deployment context',
      messagePlaceholder: 'Describe your department size, research disciplines, or pilot goals.',
      submit: 'Submit Inquiry',
      submitting: 'Submitting...',
      successTitle: 'Inquiry recorded',
      successBody: 'Your message has been saved to our PostgreSQL database. Thank you for reaching out regarding GNEXIA.',
      errorFallback: 'We could not save your inquiry right now. Please verify your entries and try again.',
    },
    workspace: {
      breadcrumbRoot: 'GNEXIA Workspace',
      overviewTitle: 'Research Workspace Hub',
      overviewSubtitle:
        'Access all GNEXIA research modules, live PostgreSQL project statistics, and recent scholarly activity.',
      signInPromptTitle: 'Sign in to access your research workspace',
      signInPromptBody:
        'Authentication uses Firebase Google Sign-In and verifies ID tokens on the Node.js backend before reading or writing PostgreSQL records.',
      signInButton: 'Sign in with Google',
      projectsHeading: 'Research Projects (PostgreSQL)',
      newProject: 'New Project',
      projectTitleLabel: 'Project title',
      projectTitlePlaceholder: 'Adaptive Grid Forecasting Using Sparse Transformers',
      disciplineLabel: 'Discipline',
      disciplinePlaceholder: 'Renewable Energy Systems',
      stageLabel: 'Initial lifecycle stage',
      questionLabel: 'Working research question (optional)',
      questionPlaceholder: 'How does temporal sparsity affect forecast calibration across regional microgrids?',
      createProject: 'Create Project',
      creatingProject: 'Saving...',
      cancel: 'Cancel',
      deleteProject: 'Delete',
      emptyProjectsTitle: 'No research projects yet',
      emptyProjectsBody: 'Create your first project record to verify the end-to-end PostgreSQL persistence layer.',
      moduleFoundationNotice: 'Planned Future Feature',
      modulePlannedScope: 'Planned module scope',
      returnToOverview: 'Return to Workspace Home',
      loading: 'Loading...',
    },
    roles: {
      undergraduate: 'Undergraduate Student',
      masters: "Master's Student",
      phd: 'PhD Candidate',
      researcher: 'University Researcher',
      supervisor: 'Academic Supervisor',
      institution: 'University / Institution',
    },
    stages: {
      discover: 'Discover',
      analyse: 'Analyse',
      write: 'Write',
      publish: 'Publish',
    },
    footer: {
      description: 'English Scientific Research & Academic Mentor. Navigate Knowledge. Advance Research.',
      platformHeading: 'Platform',
      lifecycleHeading: 'Lifecycle',
      languagesHeading: 'Language',
      copyright: '© 2026 GNEXIA. All rights reserved.',
    },
    errors: {
      boundaryTitle: 'Something went wrong',
      boundaryMessage: 'An unexpected interface error occurred. You can safely reload this section without losing saved database records.',
      retry: 'Try again',
      notFoundTitle: 'Page not found',
      notFoundMessage: 'The route you requested is not registered in the GNEXIA router configuration.',
    },
  },
  fr: {
    brand: {
      name: 'GNEXIA',
      identity: 'Mentor Académique & Recherche Scientifique en Anglais',
      concept: 'Découvrir · Analyser · Rédiger · Publier',
      slogan: 'Naviguer le Savoir. Faire Avancer la Recherche.',
    },
    nav: {
      about: 'À propos',
      features: 'Fonctionnalités',
      pricing: 'Tarifs',
      contact: 'Contact',
      privacy: 'Confidentialité',
      terms: 'Conditions',
      getStarted: 'Commencer',
      exploreFeatures: 'Découvrir les modules',
      lifecycle: 'Cycle de vie',
      audience: 'Public',
      architecture: 'Architecture',
      workspace: 'Espace',
      enterWorkspace: 'Ouvrir l’espace',
      backToHome: 'Retour à l’accueil',
      signIn: 'Connexion avec Google',
      signOut: 'Déconnexion',
      collapseSidebar: 'Réduire la navigation',
      expandSidebar: 'Déplier la navigation',
      groups: {
        overview: 'Aperçu',
        research: 'Découverte & Analyse',
        writing: 'Rédaction Scientifique',
        publication: 'Révision & Publication',
        institution: 'Encadrement & Système',
      },
      items: {
        dashboard: 'Tableau de bord',
        projects: 'Projets de recherche',
        topicDiscovery: 'Découverte de sujets',
        researchGap: 'Lacunes de recherche',
        methodology: 'Assistant méthodologique',
        literatureReview: 'Découverte bibliographique',
        literatureReviewWorkspace: 'Revue de littérature',
        readingLibrary: 'Bibliothèque de lecture',
        manuscriptEditor: 'Studio de rédaction',
        documents: 'Documents et exports',
        citations: 'Références & Citations',
        academicMentor: 'Assistant de rédaction',
        peerReview: 'Vérificateur de manuscrit',
        journalPrep: 'Recherche de revues',
        supervision: 'Cohortes d’encadrement',
        aiAssistant: 'Assistant IA de recherche',
        notifications: 'Notifications',
        admin: 'Administration',
        settings: 'Compte & Langue',
      },
    },
    hero: {
      eyebrow: 'Mentor Académique & Recherche Scientifique en Anglais',
      title: 'Pilotez vos recherches de la première question au manuscrit publié.',
      subtitle:
        'GNEXIA offre un environnement de recherche structuré aux étudiants, chercheurs et universités — réunissant veille scientifique, analyse rigoureuse, rédaction académique et préparation éditoriale au sein d’une plateforme modulaire.',
      primaryCta: 'Ouvrir l’espace',
      secondaryCta: 'Explorer l’architecture',
      imageAlt: 'Grande salle de lecture d’une bibliothèque universitaire contemporaine baignée de lumière naturelle',
      pillars: {
        discover: { title: 'Découvrir', detail: 'Formuler des questions défendables' },
        analyse: { title: 'Analyser', detail: 'Synthétiser la littérature validée' },
        write: { title: 'Rédiger', detail: 'Produire une prose scientifique claire' },
        publish: { title: 'Publier', detail: 'Préparer des manuscrits pour les revues' },
      },
    },
    lifecycle: {
      eyebrow: 'Cycle de Recherche',
      title: 'Quatre étapes rigoureuses alignées sur le travail scientifique réel.',
      subtitle:
        'Chaque module correspond à une phase précise de production académique avec une traçabilité relationnelle complète.',
      stages: {
        discover: {
          index: '01. Découvrir',
          title: 'Cadrage & Formulation du Sujet',
          summary:
            'Clarifiez le périmètre, identifiez les lacunes dans la littérature et définissez des questions de recherche vérifiables.',
          output: 'Livrable : Note de cadrage et protocole de recherche',
        },
        analyse: {
          index: '02. Analyser',
          title: 'Synthèse Bibliographique & Preuves',
          summary:
            'Organisez les sources évaluées par les pairs, comparez les méthodologies et construisez des matrices de synthèse.',
          output: 'Livrable : Corpus annoté et matrice de synthèse',
        },
        write: {
          index: '03. Rédiger',
          title: 'Rédaction Scientifique & Mentorat',
          summary:
            'Structurez vos sections IMRaD, renforcez la cohérence argumentative et gérez vos références avec précision.',
          output: 'Livrable : Manuscrit versionné et bibliographie formatée',
        },
        publish: {
          index: '04. Publier',
          title: 'Vérification Qualité & Soumission',
          summary:
            'Contrôlez la complétude structurelle, les réponses aux évaluateurs et les normes des revues avant soumission.',
          output: 'Livrable : Dossier prêt à soumettre et lettre d’accompagnement',
        },
      },
      mediaOneAlt: 'Monographies scientifiques ouvertes et carnet sur un bureau en pierre',
      mediaTwoAlt: 'Studio d’écriture académique lumineux avec épreuves de thèse reliées',
    },
    audience: {
      eyebrow: 'Publics Ciblés',
      title: 'Conçu pour chaque niveau de la communauté universitaire.',
      subtitle:
        'Du mémoire de licence aux programmes institutionnels multi-laboratoires, les rôles et flux s’adaptent avec rigueur.',
      groups: {
        undergraduate: {
          title: 'Étudiants en Licence',
          description: 'Cadre guidé pour les mémoires, le choix méthodologique et les bases de l’écriture scientifique.',
        },
        masters: {
          title: 'Étudiants en Master',
          description: 'Revue systématique, rigueur bibliographique et suivi des jalons jusqu’à la soutenance.',
        },
        phd: {
          title: 'Doctorants',
          description: 'Gestion d’un corpus pluriannuel, cohérence multi-chapitres et préparation aux revues internationales.',
        },
        researcher: {
          title: 'Chercheurs Universitaires',
          description: 'Co-rédaction structurée, conformité éditoriale et traçabilité reproductible des sources.',
        },
        supervisor: {
          title: 'Encadrants Académiques',
          description: 'Vision claire de l’avancement des doctorants et retours structurés sur les versions.',
        },
        institution: {
          title: 'Universités & Instituts',
          description: 'Gouvernance des rôles, déploiement multilingue (EN, FR, AR) et suivi institutionnel.',
        },
      },
      campusAlt: 'Cour d’un institut de recherche européen contemporain au crépuscule',
    },
    architecture: {
      eyebrow: 'Fondations Techniques',
      title: 'Une architecture monolithique modulaire prête à évoluer.',
      subtitle:
        'Ce premier jalon met en place les contrats API typés, PostgreSQL, le service serveur Gemini, Firebase Auth et le support RTL complet.',
      layers: {
        frontend: {
          title: 'React + TypeScript + Tailwind',
          detail: 'Composants UI réutilisables, navigation centralisée, routage et gestion d’erreurs React.',
        },
        backend: {
          title: 'API REST Node.js & Express',
          detail: 'Routes modulaires, validation Zod, vérification des jetons et gestion centralisée des erreurs.',
        },
        database: {
          title: 'PostgreSQL + Drizzle ORM',
          detail: 'Schéma relationnel pour les utilisateurs, projets de recherche et demandes institutionnelles.',
        },
        ai: {
          title: 'Service Gemini Côté Serveur',
          detail: 'Tous les appels IA s’exécutent uniquement sur le serveur ; aucune clé n’est exposée au navigateur.',
        },
        auth: {
          title: 'Authentification & Rôles',
          detail: 'Connexion Google Firebase côté client avec vérification cryptographique côté serveur.',
        },
        i18n: {
          title: 'Multilingue & RTL Complet',
          detail: 'Anglais par défaut avec français et arabe complets, bascule dynamique du sens de lecture.',
        },
      },
      designTokensTitle: 'Palette du Système de Design GNEXIA',
      designTokensSubtitle: 'Jetons visuels principaux validés pour les surfaces claires et la navigation.',
    },
    inquiry: {
      eyebrow: 'Demandes Institutionnelles',
      title: 'Échanger avec l’équipe d’architecture GNEXIA.',
      subtitle:
        'Soumettez une demande universitaire ou de laboratoire. Les données sont validées par Zod et enregistrées dans PostgreSQL.',
      fullName: 'Nom complet',
      fullNamePlaceholder: 'Dr. Claire Moreau',
      email: 'Email institutionnel',
      emailPlaceholder: 'nom@universite.fr',
      institution: 'Université ou institut',
      institutionPlaceholder: 'Faculté des Sciences',
      role: 'Rôle académique',
      message: 'Contexte de recherche ou de déploiement',
      messagePlaceholder: 'Précisez la taille de votre équipe, vos disciplines ou vos objectifs.',
      submit: 'Envoyer la demande',
      submitting: 'Envoi...',
      successTitle: 'Demande enregistrée',
      successBody: 'Votre message a été sauvegardé dans la base PostgreSQL.',
      errorFallback: 'Impossible d’enregistrer votre demande pour le moment. Veuillez vérifier les champs.',
    },
    workspace: {
      breadcrumbRoot: 'Espace GNEXIA',
      overviewTitle: 'Hub de l’Espace de Recherche',
      overviewSubtitle:
        'Accédez à tous les modules GNEXIA, aux statistiques PostgreSQL en direct et à votre activité récente.',
      signInPromptTitle: 'Connectez-vous pour accéder à votre espace',
      signInPromptBody:
        'L’authentification utilise Firebase Google Sign-In et vérifie les jetons côté serveur avant tout accès à PostgreSQL.',
      signInButton: 'Connexion avec Google',
      projectsHeading: 'Projets de Recherche (PostgreSQL)',
      newProject: 'Nouveau projet',
      projectTitleLabel: 'Titre du projet',
      projectTitlePlaceholder: 'Modélisation prédictive des réseaux énergétiques hybrides',
      disciplineLabel: 'Discipline',
      disciplinePlaceholder: 'Énergies renouvelables',
      stageLabel: 'Étape initiale',
      questionLabel: 'Question de recherche (optionnel)',
      questionPlaceholder: 'Quel est l’impact de la parcimonie temporelle sur la précision des prévisions ?',
      createProject: 'Créer le projet',
      creatingProject: 'Enregistrement...',
      cancel: 'Annuler',
      deleteProject: 'Supprimer',
      emptyProjectsTitle: 'Aucun projet pour le moment',
      emptyProjectsBody: 'Créez un premier projet pour valider la persistance PostgreSQL.',
      moduleFoundationNotice: 'Fonctionnalité future prévue',
      modulePlannedScope: 'Périmètre prévu du module',
      returnToOverview: 'Retour à l’accueil de l’espace',
      loading: 'Chargement...',
    },
    roles: {
      undergraduate: 'Étudiant en Licence',
      masters: 'Étudiant en Master',
      phd: 'Doctorant',
      researcher: 'Chercheur Universitaire',
      supervisor: 'Encadrant Académique',
      institution: 'Université / Institut',
    },
    stages: {
      discover: 'Découvrir',
      analyse: 'Analyser',
      write: 'Rédiger',
      publish: 'Publier',
    },
    footer: {
      description: 'Mentor Académique & Recherche Scientifique en Anglais. Naviguer le Savoir. Faire Avancer la Recherche.',
      platformHeading: 'Plateforme',
      lifecycleHeading: 'Cycle',
      languagesHeading: 'Langue',
      copyright: '© 2026 GNEXIA. Tous droits réservés.',
    },
    errors: {
      boundaryTitle: 'Une erreur est survenue',
      boundaryMessage: 'Une erreur inattendue s’est produite dans l’interface. Vos données enregistrées restent intactes.',
      retry: 'Réessayer',
      notFoundTitle: 'Page introuvable',
      notFoundMessage: 'La route demandée n’est pas enregistrée dans la configuration de GNEXIA.',
    },
  },
  ar: {
    brand: {
      name: 'GNEXIA',
      identity: 'المرشد الأكاديمي للبحث العلمي باللغة الإنجليزية',
      concept: 'استكشاف · تحليل · كتابة · نشر',
      slogan: 'نوجّه المعرفة. نرتقي بالبحث العلمي.',
    },
    nav: {
      about: 'من نحن',
      features: 'المزايا',
      pricing: 'الخطط',
      contact: 'اتصل بنا',
      privacy: 'الخصوصية',
      terms: 'الشروط والأحكام',
      getStarted: 'ابدأ الآن',
      exploreFeatures: 'استكشف المزايا',
      lifecycle: 'دورة البحث',
      audience: 'المستفيدون',
      architecture: 'البنية التقنية',
      workspace: 'مساحة العمل',
      enterWorkspace: 'دخول مساحة العمل',
      backToHome: 'العودة إلى الرئيسية',
      signIn: 'تسجيل الدخول عبر Google',
      signOut: 'تسجيل الخروج',
      collapseSidebar: 'طي القائمة الجانبية',
      expandSidebar: 'توسيع القائمة الجانبية',
      groups: {
        overview: 'نظرة عامة',
        research: 'الاستكشاف والتحليل',
        writing: 'الكتابة الأكاديمية',
        publication: 'المراجعة والنشر',
        institution: 'الإشراف والنظام',
      },
      items: {
        dashboard: 'لوحة التحكم',
        projects: 'المشاريع البحثية',
        topicDiscovery: 'استكشاف الموضوعات',
        researchGap: 'مكتشف الفجوات البحثية',
        methodology: 'مساعد المنهجية البحثية',
        literatureReview: 'استكشاف الأدبيات',
        literatureReviewWorkspace: 'مراجعة الأدبيات',
        readingLibrary: 'مكتبة القراءة',
        manuscriptEditor: 'استوديو المخطوطات',
        documents: 'المستندات والتصدير',
        citations: 'المراجع والاستشهادات',
        academicMentor: 'مساعد الكتابة العلمية',
        peerReview: 'مدقق المخطوطات',
        journalPrep: 'باحث المجلات العلمية',
        supervision: 'الإشراف الأكاديمي',
        aiAssistant: 'المساعد البحثي الذكي',
        notifications: 'الإشعارات',
        admin: 'لوحة الإدارة',
        settings: 'الحساب واللغة',
      },
    },
    hero: {
      eyebrow: 'المرشد الأكاديمي للبحث العلمي باللغة الإنجليزية',
      title: 'أدِر رحلتك البحثية من السؤال الأول حتى نشر المخطوطة.',
      subtitle:
        'توفر منصة GNEXIA بيئة بحثية متكاملة للطلاب والباحثين والجامعات، تجمع بين استكشاف الأدبيات والتحليل المنهجي والكتابة العلمية وتجهيز الأبحاث للنشر ضمن منصة معيارية موحدة.',
      primaryCta: 'دخول مساحة العمل',
      secondaryCta: 'استكشاف البنية التقنية',
      imageAlt: 'قاعة مطالعة حديثة في مكتبة جامعية مضاءة بضوء النهار الطبيعي',
      pillars: {
        discover: { title: 'استكشاف', detail: 'صياغة أسئلة بحثية دقيقة' },
        analyse: { title: 'تحليل', detail: 'تركيب الأدبيات المحكّمة' },
        write: { title: 'كتابة', detail: 'صياغة نص علمي رصين' },
        publish: { title: 'نشر', detail: 'إعداد أبحاث جاهزة للمجلات' },
      },
    },
    lifecycle: {
      eyebrow: 'دورة البحث العلمي',
      title: 'أربع مراحل منهجية مصممة وفق سير العمل الأكاديمي الحقيقي.',
      subtitle:
        'يرتبط كل وحدة في GNEXIA بمرحلة محددة من الإنتاج العلمي مع توثيق علائقي كامل للمراجع والمراجعات.',
      stages: {
        discover: {
          index: '01. الاستكشاف',
          title: 'تحديد النطاق وصياغة الإشكالية',
          summary: 'وضح نطاق البحث، وحدد الفجوات المعرفية في الدراسات السابقة، وصُغ أسئلة بحثية قابلة للاختبار.',
          output: 'المخرج: ملخص بحثي منظم وبروتوكول بحث',
        },
        analyse: {
          index: '02. التحليل',
          title: 'مراجعة الأدبيات وخرائط الأدلة',
          summary: 'نظّم المصادر المحكّمة، وقارن المناهج البحثية، وابنِ مصفوفات تحليلية شفافة ومستدامة.',
          output: 'المخرج: مجموعة مراجع مشروحة ومصفوفة مقارنة',
        },
        write: {
          index: '03. الكتابة',
          title: 'الصياغة العلمية والإرشاد الأكاديمي',
          summary: 'نظّم أقسام البحث وفق معايير IMRaD، وحسّن تماسك الحجج وجودة اللغة الأكاديمية وإدارة الاستشهادات.',
          output: 'المخرج: مخطوطة مؤرخة وقائمة مراجع منسّقة',
        },
        publish: {
          index: '04. النشر',
          title: 'ضبط الجودة والتجهيز للمجلات',
          summary: 'تحقق من اكتمال البنية العلمية، وسجلات الرد على المحكمين، ومتطلبات التنسيق قبل الإرسال.',
          output: 'المخرج: حزمة إرسال متكاملة ورسالة تقديم',
        },
      },
      mediaOneAlt: 'كتب علمية مفتوحة ودفتر ملاحظات على مكتب حجري هادئ',
      mediaTwoAlt: 'مكتب كتابة أكاديمي مشرق يضم نسخاً مجلدة من الرسائل العلمية',
    },
    audience: {
      eyebrow: 'الفئات المستفيدة',
      title: 'مصممة لجميع مستويات المجتمع الأكاديمي.',
      subtitle: 'من مشاريع التخرج الجامعية إلى برامج البحث المؤسسي، تتكيّف الصلاحيات وسير العمل بسلاسة.',
      groups: {
        undergraduate: {
          title: 'طلاب البكالوريوس',
          description: 'إطار موجّه لمشاريع التخرج واختيار المنهجية وأساسيات الكتابة الأكاديمية.',
        },
        masters: {
          title: 'طلاب الماجستير',
          description: 'مراجعة منهجية للأدبيات وتنظيم المراجع ومتابعة المراحل حتى المناقشة.',
        },
        phd: {
          title: 'مرشحو الدكتوراه',
          description: 'إدارة مراجع متعددة السنوات وتماسك الفصول والتحضير للنشر في المجلات الدولية.',
        },
        researcher: {
          title: 'الباحثون الجامعيون',
          description: 'كتابة تعاونية للمخطوطات والتحقق من متطلبات المجلات وتوثيق الأدلة.',
        },
        supervisor: {
          title: 'المشرفون الأكاديميون',
          description: 'متابعة واضحة لتقدم الطلبة وتقديم ملاحظات منهجية منظمة.',
        },
        institution: {
          title: 'الجامعات ومراكز البحث',
          description: 'إدارة مركزية للأدوار ودعم كامل للغات الإنجليزية والفرنسية والعربية.',
        },
      },
      campusAlt: 'ساحة معهد بحثي أوروبي معاصر عند الغروب',
    },
    architecture: {
      eyebrow: 'الأساس التقني',
      title: 'بنية أحادية معيارية قابلة للتوسع المؤسسي.',
      subtitle:
        'يؤسس هذا الإصدار الأول لواجهات API موثّقة، وقاعدة بيانات PostgreSQL، وخدمة Gemini على الخادم، ومصادقة Firebase، ودعم كامل لاتجاه RTL.',
      layers: {
        frontend: {
          title: 'React + TypeScript + Tailwind',
          detail: 'مكونات واجهة قابلة لإعادة الاستخدام، وتوجيه منظم، ونظام معالجة أخطاء متكامل.',
        },
        backend: {
          title: 'واجهة Node.js و Express REST',
          detail: 'مسارات معيارية، والتحقق من المدخلات عبر Zod، وحماية المسارات بالتحقق من الهوية.',
        },
        database: {
          title: 'PostgreSQL + Drizzle ORM',
          detail: 'مخطط علائقي للمستخدمين والمشاريع البحثية وطلبات المؤسسات عبر اتصال مجمّع.',
        },
        ai: {
          title: 'خدمة Gemini على الخادم',
          detail: 'تُنفّذ جميع طلبات الذكاء الاصطناعي حصرياً على الخادم دون كشف أي مفاتيح في المتصفح.',
        },
        auth: {
          title: 'المصادقة والصلاحيات',
          detail: 'تسجيل الدخول عبر Google باستخدام Firebase مع تحقق تشفيري من الرمز على الخادم.',
        },
        i18n: {
          title: 'دعم متعدد اللغات واتجاه RTL',
          detail: 'الإنجليزية كلغة افتراضية مع الفرنسية والعربية وتبديل تلقائي لاتجاه الصفحة والخطوط.',
        },
      },
      designTokensTitle: 'لوحة ألوان نظام تصميم GNEXIA',
      designTokensSubtitle: 'الألوان الأساسية المعتمدة للهوية البصرية الأكاديمية.',
    },
    inquiry: {
      eyebrow: 'تواصل المؤسسات',
      title: 'تواصل مع فريق بنية GNEXIA.',
      subtitle: 'أرسل استفسارك الأكاديمي أو المؤسسي. يتم التحقق من البيانات وحفظها مباشرة في PostgreSQL.',
      fullName: 'الاسم الكامل',
      fullNamePlaceholder: 'د. أحمد المنصور',
      email: 'البريد الإلكتروني المؤسسي',
      emailPlaceholder: 'name@university.edu',
      institution: 'الجامعة أو مركز البحث',
      institutionPlaceholder: 'كلية العلوم والهندسة',
      role: 'الدور الأكاديمي',
      message: 'تفاصيل البحث أو احتياجات المؤسسة',
      messagePlaceholder: 'اذكر حجم القسم أو التخصصات البحثية أو أهداف التجربة.',
      submit: 'إرسال الطلب',
      submitting: 'جارٍ الإرسال...',
      successTitle: 'تم تسجيل الطلب',
      successBody: 'تم حفظ رسالتك في قاعدة بيانات PostgreSQL بنجاح.',
      errorFallback: 'تعذر حفظ الطلب حالياً. يرجى التحقق من الحقول والمحاولة مجدداً.',
    },
    workspace: {
      breadcrumbRoot: 'مساحة عمل GNEXIA',
      overviewTitle: 'مركز مساحة العمل البحثية',
      overviewSubtitle:
        'وصول موحد إلى جميع وحدات GNEXIA البحثية وإحصاءات PostgreSQL الحية وأحدث الأنشطة.',
      signInPromptTitle: 'سجّل الدخول للوصول إلى مساحة العمل',
      signInPromptBody: 'تعتمد المصادقة على تسجيل الدخول عبر Google والتحقق من الرمز في الخادم قبل قراءة أو كتابة بيانات PostgreSQL.',
      signInButton: 'تسجيل الدخول عبر Google',
      projectsHeading: 'المشاريع البحثية (PostgreSQL)',
      newProject: 'مشروع جديد',
      projectTitleLabel: 'عنوان المشروع',
      projectTitlePlaceholder: 'تحليل الشبكات الكهربائية الذكية باستخدام النماذج المتفرقة',
      disciplineLabel: 'التخصص',
      disciplinePlaceholder: 'أنظمة الطاقة المتجددة',
      stageLabel: 'المرحلة الابتدائية',
      questionLabel: 'سؤال البحث المبدئي (اختياري)',
      questionPlaceholder: 'كيف يؤثر التمثيل المتفرق للبيانات في دقة التنبؤ؟',
      createProject: 'إنشاء المشروع',
      creatingProject: 'جارٍ الحفظ...',
      cancel: 'إلغاء',
      deleteProject: 'حذف',
      emptyProjectsTitle: 'لا توجد مشاريع بحثية بعد',
      emptyProjectsBody: 'أنشئ مشروعك الأول للتحقق من التكامل الكامل مع PostgreSQL.',
      moduleFoundationNotice: 'ميزة مستقبلية مخططة',
      modulePlannedScope: 'النطاق المخطط للوحدة',
      returnToOverview: 'العودة إلى رئيسية مساحة العمل',
      loading: 'جارٍ التحميل...',
    },
    roles: {
      undergraduate: 'طالب بكالوريوس',
      masters: 'طالب ماجستير',
      phd: 'مرشح دكتوراه',
      researcher: 'باحث جامعي',
      supervisor: 'مشرف أكاديمي',
      institution: 'جامعة / مؤسسة',
    },
    stages: {
      discover: 'استكشاف',
      analyse: 'تحليل',
      write: 'كتابة',
      publish: 'نشر',
    },
    footer: {
      description: 'المرشد الأكاديمي للبحث العلمي باللغة الإنجليزية. نوجّه المعرفة. نرتقي بالبحث العلمي.',
      platformHeading: 'المنصة',
      lifecycleHeading: 'دورة البحث',
      languagesHeading: 'اللغة',
      copyright: '© 2026 GNEXIA. جميع الحقوق محفوظة.',
    },
    errors: {
      boundaryTitle: 'حدث خطأ غير متوقع',
      boundaryMessage: 'حدث خطأ في واجهة العرض. يمكنك إعادة المحاولة بأمان دون فقدان البيانات المحفوظة.',
      retry: 'إعادة المحاولة',
      notFoundTitle: 'الصفحة غير موجودة',
      notFoundMessage: 'المسار المطلوب غير مسجل في إعدادات توجيه GNEXIA.',
    },
  },
};
