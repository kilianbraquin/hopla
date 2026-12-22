import type { ComponentType, SVGProps } from "react";
import ConfluenceIcon from "@/icons/brands/confluence.svg?react";
import GithubIcon from "@/icons/brands/github.svg?react";
import JiraIcon from "@/icons/brands/jira.svg?react";
import FigmaIcon from "@/icons/figma.svg?react";
import SlackIcon from "@/icons/slack.svg?react";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";
import type { LinkService } from "@/lib/links";

export type SvgIcon = ComponentType<SVGProps<SVGSVGElement>>;

export const LINK_SERVICES: Record<
  LinkService,
  { name: string; Icon: SvgIcon; iconClassName?: string }
> = {
  jira: { name: "Jira", Icon: JiraIcon, iconClassName: ATLASSIAN_BLUE },
  confluence: { name: "Confluence", Icon: ConfluenceIcon, iconClassName: ATLASSIAN_BLUE },
  github: { name: "GitHub", Icon: GithubIcon },
  figma: { name: "Figma", Icon: FigmaIcon },
  slack: { name: "Slack", Icon: SlackIcon },
};
