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
      title: "Connect your coding agent and choose its workflow",
      describe: ({
        taskId,
        mcpServerUrl,
      }) => `Once connected to Hopla, your agent can create your tasks and keep them up to date while it works. To connect it, send it this message:

\`\`\`
${CODING_AGENT_MESSAGES.en.connection(mcpServerUrl)}
\`\`\`

Then choose how it tracks your work: when to create a task, what to write in it, who archives it. It proposes a whole workflow, which you accept or adjust and which it saves in its instructions, then offers to create your first projects, with the tasks of your current work. To start, send it this message, in a new session:

\`\`\`
${CODING_AGENT_MESSAGES.en.workflow}, then mark the task Hopla#${taskId} as done
\`\`\``,
    },
    integrations: {
      title: "Enable Claude Code, Jira and GitHub",
      description: `Enable the integrations of the tools you use:

- [Claude Code](/settings/integrations/claude-code): open a session from a task that is in a project
- [Jira](/settings/integrations/jira): follow your tickets, and find the ones assigned to you in the inbox
- [GitHub](/settings/integrations/github): follow your pull requests, and find the ones to review in the inbox`,
    },
    applicationInstallation: {
      title: "Install Hopla as an application",
      description: `Hopla opens in its own window, with its icon in the Dock, rather than in a tab among the others

- Chrome or Edge: the install icon in the address bar
- Safari: File > Add to Dock

Firefox cannot install it`,
    },
  },
  fr: {
    agentSetup: {
      title: "Connecter votre agent de code et choisir son workflow",
      describe: ({
        taskId,
        mcpServerUrl,
      }) => `Une fois connecté à Hopla, votre agent peut créer vos tâches et les tenir à jour pendant qu'il travaille. Pour le connecter, envoyez-lui ce message :

\`\`\`
${CODING_AGENT_MESSAGES.fr.connection(mcpServerUrl)}
\`\`\`

Choisissez ensuite comment il suit votre travail : quand créer une tâche, quoi y écrire, qui l'archive. Il vous propose un workflow complet, que vous acceptez ou ajustez et qu'il enregistre dans ses instructions, puis de créer vos premiers projets, avec les tâches de votre travail en cours. Pour commencer, envoyez-lui ce message, dans une nouvelle session :

\`\`\`
${CODING_AGENT_MESSAGES.fr.workflow}, puis marque la tâche Hopla#${taskId} comme terminée
\`\`\``,
    },
    integrations: {
      title: "Activer Claude Code, Jira et GitHub",
      description: `Activez les intégrations des outils que vous utilisez :

- [Claude Code](/settings/integrations/claude-code) : ouvrir une session depuis une tâche rangée dans un projet
- [Jira](/settings/integrations/jira) : suivre vos tickets, et retrouver dans « À traiter » ceux qui vous sont assignés
- [GitHub](/settings/integrations/github) : suivre vos pull requests, et retrouver dans « À traiter » celles à relire`,
    },
    applicationInstallation: {
      title: "Installer Hopla comme application",
      description: `Hopla s'ouvre dans sa propre fenêtre, avec son icône dans le Dock, plutôt que dans un onglet parmi les autres

- Chrome ou Edge : l'icône d'installation dans la barre d'adresse
- Safari : Fichier > Ajouter au Dock

Firefox ne permet pas de l'installer`,
    },
  },
};
