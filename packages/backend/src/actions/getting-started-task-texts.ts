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
};

export const GETTING_STARTED_TASK_TEXTS: Record<GettingStartedLocale, GettingStartedTaskTexts> = {
  en: {
    agentConnection: {
      title: "Connect your coding agent to Hopla",
      describe: ({ taskId, mcpServerUrl }) => `Send this to your coding agent:

\`\`\`
Add the MCP server ${mcpServerUrl} to your user configuration, under the name ${MCP_SERVER_NAME}
\`\`\`

Then this in a new session:

\`\`\`
Mark Hopla#${taskId} as done
\`\`\`

The task leaves the list once your agent is connected`,
    },
    workflowChoice: {
      title: "Choose which work gets a task",
      description: `Run the \`${SETUP_WORKFLOW_PROMPT_NAME}\` prompt of Hopla in a new session: it asks when to create a task, what to write in it and who archives it, then your agent saves your answers in its instructions

With Claude Code:

\`\`\`
${CLAUDE_CODE_SETUP_WORKFLOW_COMMAND}
\`\`\`

Your agent can then mark this task as done`,
    },
    integrations: {
      title: "Enable Jira and GitHub",
      description: `Your tasks then show the state of their tickets and pull requests, and the inbox suggests the tickets assigned to you and the reviews asked of you

[Open the settings](/settings/integrations)`,
    },
  },
  fr: {
    agentConnection: {
      title: "Connecter votre agent de code à Hopla",
      describe: ({ taskId, mcpServerUrl }) => `Envoyez ceci à votre agent de code :

\`\`\`
Ajoute le serveur MCP ${mcpServerUrl} à ta configuration utilisateur, sous le nom ${MCP_SERVER_NAME}
\`\`\`

Puis ceci dans une nouvelle session :

\`\`\`
Termine Hopla#${taskId}
\`\`\`

La tâche quitte la liste une fois votre agent connecté`,
    },
    workflowChoice: {
      title: "Choisir quel travail devient une tâche",
      description: `Lancez le prompt \`${SETUP_WORKFLOW_PROMPT_NAME}\` de Hopla dans une nouvelle session : il demande quand créer une tâche, quoi y écrire et qui l'archive, puis votre agent enregistre vos réponses dans ses instructions

Avec Claude Code :

\`\`\`
${CLAUDE_CODE_SETUP_WORKFLOW_COMMAND}
\`\`\`

Votre agent peut ensuite terminer cette tâche`,
    },
    integrations: {
      title: "Activer Jira et GitHub",
      description: `Vos tâches montrent alors l'état de leurs tickets et de leurs pull requests, et la boîte de réception propose les tickets qui vous sont assignés et les reviews qu'on vous demande

[Ouvrir les réglages](/settings/integrations)`,
    },
  },
};
