import {
  CLAUDE_CODE_SETUP_WORKFLOW_COMMAND,
  MCP_SERVER_NAME,
  SETUP_WORKFLOW_PROMPT_NAME,
} from "../coding-agent-setup.ts";

export const GETTING_STARTED_LOCALES = ["en", "fr"] as const;

type GettingStartedLocale = (typeof GETTING_STARTED_LOCALES)[number];

type TaskText = { title: string; description: string };

type GettingStartedTaskTexts = {
  agentConnection: {
    title: string;
    describe: (context: { taskId: number; mcpServerUrl: string }) => string;
  };
  workflowChoice: TaskText;
  integrations: TaskText;
  applicationInstallation: TaskText;
};

export const GETTING_STARTED_TASK_TEXTS: Record<GettingStartedLocale, GettingStartedTaskTexts> = {
  en: {
    agentConnection: {
      title: "Connect your coding agent",
      describe: ({
        taskId,
        mcpServerUrl,
      }) => `Once connected to Hopla, your agent can create your tasks and keep them up to date while it works. To connect it, send it this message:

\`\`\`
Add the HTTP MCP server ${mcpServerUrl} to your user configuration, under the name ${MCP_SERVER_NAME}
\`\`\`

Then this one, in a new session:

\`\`\`
Mark the task Hopla#${taskId} as done
\`\`\`

If the connection works, this task moves to the archive`,
    },
    workflowChoice: {
      title: "Choose how your agent tracks your work",
      description: `When to create a task, what to write in it, who archives it: you decide. In a new session, run the \`${SETUP_WORKFLOW_PROMPT_NAME}\` prompt of the Hopla MCP server: it asks you these questions, then your agent saves your answers in its instructions

With Claude Code:

\`\`\`
${CLAUDE_CODE_SETUP_WORKFLOW_COMMAND}
\`\`\`

With another agent, look for it among its commands (it must support MCP prompts)

Once your answers are saved, ask your agent to mark this task as done`,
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
    agentConnection: {
      title: "Connecter votre agent de code",
      describe: ({
        taskId,
        mcpServerUrl,
      }) => `Une fois connecté à Hopla, votre agent peut créer vos tâches et les tenir à jour pendant qu'il travaille. Pour le connecter, envoyez-lui ce message :

\`\`\`
Ajoute le serveur MCP HTTP ${mcpServerUrl} à ta configuration utilisateur, sous le nom ${MCP_SERVER_NAME}
\`\`\`

Puis celui-ci, dans une nouvelle session :

\`\`\`
Marque la tâche Hopla#${taskId} comme terminée
\`\`\`

Si la connexion fonctionne, cette tâche part dans les archives`,
    },
    workflowChoice: {
      title: "Choisir comment votre agent suit votre travail",
      description: `Quand créer une tâche, quoi y écrire, qui l'archive : c'est vous qui décidez. Dans une nouvelle session, lancez le prompt \`${SETUP_WORKFLOW_PROMPT_NAME}\` du serveur MCP de Hopla : il vous pose ces questions, puis votre agent enregistre vos réponses dans ses instructions

Avec Claude Code :

\`\`\`
${CLAUDE_CODE_SETUP_WORKFLOW_COMMAND}
\`\`\`

Avec un autre agent, cherchez-le parmi ses commandes (il doit prendre en charge les prompts MCP)

Une fois vos réponses enregistrées, demandez à votre agent de marquer cette tâche comme terminée`,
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
