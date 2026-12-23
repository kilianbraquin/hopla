export const GETTING_STARTED_LOCALES = ["en", "fr"] as const;

type GettingStartedLocale = (typeof GETTING_STARTED_LOCALES)[number];

type TaskText = {
  title: string;
  describe: (context: { taskId: number; mcpServerUrl: string }) => string;
};

type GettingStartedTaskTexts = {
  agentConnection: TaskText;
  workflowChoice: TaskText;
  integrations: TaskText;
};

export const GETTING_STARTED_TASK_TEXTS: Record<GettingStartedLocale, GettingStartedTaskTexts> = {
  en: {
    agentConnection: {
      title: "Connect your coding agent to Hopla",
      describe: ({ taskId, mcpServerUrl }) => `Send this to your coding agent:

\`\`\`
Add the MCP server ${mcpServerUrl} to your user configuration, under the name hopla
\`\`\`

Then this in a new session:

\`\`\`
Mark Hopla#${taskId} as done
\`\`\`

The task leaves the list once your agent is connected`,
    },
    workflowChoice: {
      title: "Choose which work gets a task",
      describe:
        () => `Run the \`setup-workflow\` prompt of Hopla in a new session: it asks when to create a task, what to write in it and who archives it, then your agent saves your answers in its instructions

With Claude Code:

\`\`\`
/mcp__hopla__setup-workflow
\`\`\`

Your agent can then mark this task as done`,
    },
    integrations: {
      title: "Enable Jira and GitHub",
      describe:
        () => `Your tasks then show the state of their tickets and pull requests, and the inbox suggests the tickets assigned to you and the reviews asked of you

[Open the settings](/settings/integrations)`,
    },
  },
  fr: {
    agentConnection: {
      title: "Connecter votre agent de code à Hopla",
      describe: ({ taskId, mcpServerUrl }) => `Envoyez ceci à votre agent de code :

\`\`\`
Ajoute le serveur MCP ${mcpServerUrl} à ta configuration utilisateur, sous le nom hopla
\`\`\`

Puis ceci dans une nouvelle session :

\`\`\`
Termine Hopla#${taskId}
\`\`\`

La tâche quitte la liste une fois votre agent connecté`,
    },
    workflowChoice: {
      title: "Choisir quel travail devient une tâche",
      describe:
        () => `Lancez le prompt \`setup-workflow\` de Hopla dans une nouvelle session : il demande quand créer une tâche, quoi y écrire et qui l'archive, puis votre agent enregistre vos réponses dans ses instructions

Avec Claude Code :

\`\`\`
/mcp__hopla__setup-workflow
\`\`\`

Votre agent peut ensuite terminer cette tâche`,
    },
    integrations: {
      title: "Activer Jira et GitHub",
      describe:
        () => `Vos tâches montrent alors l'état de leurs tickets et de leurs pull requests, et la boîte de réception propose les tickets qui vous sont assignés et les reviews qu'on vous demande

[Ouvrir les réglages](/settings/integrations)`,
    },
  },
};
