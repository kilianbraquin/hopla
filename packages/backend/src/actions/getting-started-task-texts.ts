import { CODING_AGENT_MESSAGES } from "../coding-agent-setup.ts";

export const GETTING_STARTED_LOCALES = ["en", "fr"] as const;

type GettingStartedLocale = (typeof GETTING_STARTED_LOCALES)[number];

type TaskText = { title: string; description: string };

type GettingStartedTaskTexts = {
  agentSetup: {
    title: string;
    describe: (context: { taskId: number; mcpServerUrl: string }) => string;
  };
  integrations: TaskText;
  applicationInstallation: TaskText;
};

export const GETTING_STARTED_TASK_TEXTS: Record<GettingStartedLocale, GettingStartedTaskTexts> = {
  en: {
    agentSetup: {
      title: "Connect your coding agent",
      describe: ({
        taskId,
        mcpServerUrl,
      }) => `Hopla is your to-do list: everything you have to do, in one place. Your coding agent can fill it in and keep it up to date while it works. To connect it, send it two messages.

**1. Connect it to Hopla** by sending it this message:

\`\`\`
${CODING_AGENT_MESSAGES.en.connection(mcpServerUrl)}
\`\`\`

**2. Choose how it tracks your work** by sending it this one, in a new session:

\`\`\`
${CODING_AGENT_MESSAGES.en.workflow}, then mark the task Hopla#${taskId} as done
\`\`\`

It will suggest simple rules: when to create a task, what to write in it, who archives it. Keep them as they are or adjust them, then it will help you create your first projects.

You can find these messages again in the settings, in the [Coding agent](/settings/coding-agent) tab.`,
    },
    integrations: {
      title: "Connect the tools you use",
      description: `Hopla is more useful once connected to your tools. Nothing is required: enable only what you need, from the [Integrations](/settings/integrations) page.

- **Claude Code**: open a session right from a task, in the Claude desktop app
- **Jira**: follow the status and the comments of your tickets, and find the ones assigned to you
- **GitHub**: follow the status, the comments and the CI of your pull requests, and find the ones you have to review`,
    },
    applicationInstallation: {
      title: "Install Hopla as an application (optional)",
      description: `Hopla works very well in a browser tab: if that suits you, simply delete this task. If you would rather give it its own window, with its icon in the Dock, install it:

- **Chrome or Edge**: click the install icon in the address bar
- **Safari**: choose File > Add to Dock

**Note:** Firefox cannot install Hopla as an application`,
    },
  },
  fr: {
    agentSetup: {
      title: "Connecter votre agent de code",
      describe: ({
        taskId,
        mcpServerUrl,
      }) => `Hopla est votre liste de tâches : tout ce que vous avez à faire, au même endroit. Votre agent de code peut la remplir et la tenir à jour pendant qu'il travaille. Pour le connecter, envoyez-lui deux messages.

**1. Connectez-le à Hopla** en lui envoyant ce message :

\`\`\`
${CODING_AGENT_MESSAGES.fr.connection(mcpServerUrl)}
\`\`\`

**2. Choisissez comment il suit votre travail** en lui envoyant celui-ci, dans une nouvelle session :

\`\`\`
${CODING_AGENT_MESSAGES.fr.workflow}, puis marque la tâche Hopla#${taskId} comme terminée
\`\`\`

Il vous proposera des règles simples : quand créer une tâche, quoi y écrire, qui l'archive. Gardez-les telles quelles ou ajustez-les, puis il vous aidera à créer vos premiers projets.

Vous retrouverez ces messages dans les réglages, onglet [Agent de code](/settings/coding-agent).`,
    },
    integrations: {
      title: "Brancher les outils que vous utilisez",
      description: `Hopla est plus utile une fois relié à vos outils. Rien d'obligatoire : activez seulement ce qui vous sert, depuis la page [Intégrations](/settings/integrations).

- **Claude Code** : ouvrez une session directement depuis une tâche, dans l'application de bureau Claude
- **Jira** : suivez le statut et les commentaires de vos tickets, et retrouvez ceux qui vous sont assignés
- **GitHub** : suivez le statut, les commentaires et la CI de vos pull requests, et retrouvez celles que vous devez relire`,
    },
    applicationInstallation: {
      title: "Installer Hopla comme application (facultatif)",
      description: `Hopla fonctionne très bien dans un onglet de votre navigateur : si cela vous convient, supprimez simplement cette tâche. Si vous préférez lui donner sa propre fenêtre, avec son icône dans le Dock, installez-le :

- **Chrome ou Edge** : cliquez sur l'icône d'installation dans la barre d'adresse
- **Safari** : choisissez Fichier > Ajouter au Dock

**Note :** Firefox ne peut pas installer Hopla comme application`,
    },
  },
};
