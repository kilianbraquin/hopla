# Changelog

## [1.19.0](https://github.com/kilianbraquin/hopla/compare/v1.18.0...v1.19.0) (2027-01-02)


### Features

* change a task that another one waits for from its menu, and stop waiting for it in one click ([#208](https://github.com/kilianbraquin/hopla/issues/208)) ([57f4234](https://github.com/kilianbraquin/hopla/commit/57f4234f6816a1348f57f4dba47363e090e989d9))
* create a task from a simpler dialog, with its title in large above its status and its project ([#194](https://github.com/kilianbraquin/hopla/issues/194)) ([421584b](https://github.com/kilianbraquin/hopla/commit/421584b8ee160d7d7651028e6cac9b2fc25df888))
* edit the description and the working directories of a project from its page ([#206](https://github.com/kilianbraquin/hopla/issues/206)) ([d045e8d](https://github.com/kilianbraquin/hopla/commit/d045e8dc38d21195e7f76202cadbb44ad202be18))
* let a task wait for the activity of its GitHub pull requests ([#203](https://github.com/kilianbraquin/hopla/issues/203)) ([4440d71](https://github.com/kilianbraquin/hopla/commit/4440d71e8aeb9c1abe4beac6737b5d9b85f2d56b))
* see what happened on the Jira tickets a task waits for ([#205](https://github.com/kilianbraquin/hopla/issues/205)) ([ae0a0f1](https://github.com/kilianbraquin/hopla/commit/ae0a0f165a92bdc7aa43b907ae6e2871a75a965a))
* see what happened on the pull requests a task waits for ([#204](https://github.com/kilianbraquin/hopla/issues/204)) ([f53b449](https://github.com/kilianbraquin/hopla/commit/f53b449b8fc24603ba86e26cf6fa39ce45cc8abd))
* show the next tasks in white and make the ones in progress stand out more ([#195](https://github.com/kilianbraquin/hopla/issues/195)) ([7d6988a](https://github.com/kilianbraquin/hopla/commit/7d6988af7bd93460804bc6e15fbd1141012738be))
* show the pull requests of a task without their checks, for links that are simpler to read ([#202](https://github.com/kilianbraquin/hopla/issues/202)) ([d1e6d1a](https://github.com/kilianbraquin/hopla/commit/d1e6d1ae6f7a706cdaa6839b23b90e6330de4260))
* show what changed on the links of a task only while the task waits for it ([#192](https://github.com/kilianbraquin/hopla/issues/192)) ([4a72843](https://github.com/kilianbraquin/hopla/commit/4a7284388dcdd26fa6982fb876ae43a020850030))
* tell a canceled task from one of the backlog by its darker pill, and show what is done in a brighter green ([#196](https://github.com/kilianbraquin/hopla/issues/196)) ([e44f15d](https://github.com/kilianbraquin/hopla/commit/e44f15d0720ce92b556f671a1875b8cb677b95f0))
* tell the date a waiting task waits for, and see when its wait has ended ([#199](https://github.com/kilianbraquin/hopla/issues/199)) ([b0ea7e3](https://github.com/kilianbraquin/hopla/commit/b0ea7e3d4acb074a5cf33f0a966aa80ee019879a))
* tell the tasks that wait for a review or an answer from the ones in progress, with the new waiting status ([#197](https://github.com/kilianbraquin/hopla/issues/197)) ([bda5efb](https://github.com/kilianbraquin/hopla/commit/bda5efb2213ca70d6d3f313dc531be9130c13369))
* tell which tasks a waiting task waits for, and see when none of them is left ([#200](https://github.com/kilianbraquin/hopla/issues/200)) ([c396b93](https://github.com/kilianbraquin/hopla/commit/c396b93c719c5948d06344a87e9388f7a954b575))


### Bug Fixes

* close a tooltip as soon as the pointer leaves its element ([#215](https://github.com/kilianbraquin/hopla/issues/215)) ([1eda1fc](https://github.com/kilianbraquin/hopla/commit/1eda1fc445fe63316f9d24f02734212b9270d8ec))
* show a Jira ticket of another site as a plain link instead of telling that its page couldn't be read ([#212](https://github.com/kilianbraquin/hopla/issues/212)) ([93ed86f](https://github.com/kilianbraquin/hopla/commit/93ed86f61956f2bfcec7885264ae55bdb96ccd18))
* stop a title from being edited again when a dialog opened from its menu closes ([#210](https://github.com/kilianbraquin/hopla/issues/210)) ([8596285](https://github.com/kilianbraquin/hopla/commit/8596285885229f5159bf8f3d29dd9180a210a209))

## [1.18.0](https://github.com/kilianbraquin/hopla/compare/v1.17.0...v1.18.0) (2026-12-31)


### Features

* add a subtask from a button next to the subtask count, shown on hover ([#190](https://github.com/kilianbraquin/hopla/issues/190)) ([03d33c1](https://github.com/kilianbraquin/hopla/commit/03d33c14b7244b1417cb3f6c5f98d1981b4e7b88))
* add a subtask from the right-click menu of a task, and change a parent task next to its title ([#167](https://github.com/kilianbraquin/hopla/issues/167)) ([19f8eb8](https://github.com/kilianbraquin/hopla/commit/19f8eb8fb2c47d8e40d17fc7abc623aa32ffa822))
* choose in the settings which subtasks are shown under their parent task ([#173](https://github.com/kilianbraquin/hopla/issues/173)) ([f11080d](https://github.com/kilianbraquin/hopla/commit/f11080d36740880ff85572ea4547d004e2a899aa))
* click anywhere on a property of a task to change it, and check its tags in one menu ([#181](https://github.com/kilianbraquin/hopla/issues/181)) ([c914787](https://github.com/kilianbraquin/hopla/commit/c91478712509010e8905db8efce90ca22366d30c))
* create a task from any suggestion without unfolding it first ([#188](https://github.com/kilianbraquin/hopla/issues/188)) ([787f681](https://github.com/kilianbraquin/hopla/commit/787f68122bd72fe72a4058cff20bc8153e78ad4c))
* create a task with the keyboard shortcut while another task is open ([#162](https://github.com/kilianbraquin/hopla/issues/162)) ([7748876](https://github.com/kilianbraquin/hopla/commit/7748876a240b1e6d0952d311a0711a6b45ae04b9))
* delete a task, a project or a tag from the menu next to its name ([#185](https://github.com/kilianbraquin/hopla/issues/185)) ([d4a63bd](https://github.com/kilianbraquin/hopla/commit/d4a63bdc44692063bbcb98911ca1399deb021a0b))
* keep the links of a task in the card of its properties, and edit or delete each from its own menu ([#187](https://github.com/kilianbraquin/hopla/issues/187)) ([c8ca3e6](https://github.com/kilianbraquin/hopla/commit/c8ca3e6b63451cd530268687fa494bfed14a1a94))
* show "No tag" on a task that has none ([#183](https://github.com/kilianbraquin/hopla/issues/183)) ([9610e66](https://github.com/kilianbraquin/hopla/commit/9610e665c4b473090f912eb0682797096d22a4d1))
* show each status in the menus and the filters as the pill it has in the lists ([#179](https://github.com/kilianbraquin/hopla/issues/179)) ([aa21ff5](https://github.com/kilianbraquin/hopla/commit/aa21ff55edd322694ed96864bc6f2e9970ea272b))
* show the active subtasks under their parent task in the lists ([#164](https://github.com/kilianbraquin/hopla/issues/164)) ([4ce74ba](https://github.com/kilianbraquin/hopla/commit/4ce74ba3fe8a78aae2290bf95b88ddf4134795d3))
* show the changelog of each version in the settings ([#165](https://github.com/kilianbraquin/hopla/issues/165)) ([b237ca7](https://github.com/kilianbraquin/hopla/commit/b237ca785d18d3e0400d14f9fe83561fb8f3bc86))
* show the links of a task in a section of their own, and add one from the menu next to its title ([#189](https://github.com/kilianbraquin/hopla/issues/189)) ([a889163](https://github.com/kilianbraquin/hopla/commit/a889163baa19423c516937d2cf8369eecad3eaf6))
* show the reference of each task in the search ([#175](https://github.com/kilianbraquin/hopla/issues/175)) ([b6d6a55](https://github.com/kilianbraquin/hopla/commit/b6d6a553537bdf86cef7fefd2c44c00e834cead3))
* show the task suggestions in place of the task list, not in a dialog over it ([#174](https://github.com/kilianbraquin/hopla/issues/174)) ([b03ae2e](https://github.com/kilianbraquin/hopla/commit/b03ae2eb7bcb654d9e9aede1b88c2a36f0d87f38))
* stop the workflow recommended to agents from deciding which tasks are next ([#160](https://github.com/kilianbraquin/hopla/issues/160)) ([865b938](https://github.com/kilianbraquin/hopla/commit/865b9384141c4bc4f641bd6c06ee99b2d9097138))
* tell the project of each task when adding a subtask or choosing a parent task ([#172](https://github.com/kilianbraquin/hopla/issues/172)) ([da9210b](https://github.com/kilianbraquin/hopla/commit/da9210b44b6ffce54ce7123f2bc49fd895e22dc8))
* tell why no task is suggested when Jira or GitHub cannot be read ([#177](https://github.com/kilianbraquin/hopla/issues/177)) ([c1fa220](https://github.com/kilianbraquin/hopla/commit/c1fa220b6bd16370d3b80924824d640c1e24f977))


### Bug Fixes

* keep each change when several tags or links of a task are edited in a row ([#182](https://github.com/kilianbraquin/hopla/issues/182)) ([767c307](https://github.com/kilianbraquin/hopla/commit/767c307fe826d7d981dccc5b439f3a1a1c3e6acc))
* make the focus ring easier to see when navigating with the keyboard ([#184](https://github.com/kilianbraquin/hopla/issues/184)) ([9e5b980](https://github.com/kilianbraquin/hopla/commit/9e5b980d90f60fe78d493f334520ac73c71f2336))
* open a project, a tag or a working directory with Enter from the keyboard ([#186](https://github.com/kilianbraquin/hopla/issues/186)) ([97a23b6](https://github.com/kilianbraquin/hopla/commit/97a23b6f1c7039b8ac2e7ee358e029a9d7c93919))
* open the first task of the search when Enter follows a number ([#180](https://github.com/kilianbraquin/hopla/issues/180)) ([e2a0a5c](https://github.com/kilianbraquin/hopla/commit/e2a0a5c97dade3d0ef2247af21355730548001e7))
* stop the Tab key from moving behind the dialog of a task after a subtask or a link is removed from it ([#171](https://github.com/kilianbraquin/hopla/issues/171)) ([8d8d304](https://github.com/kilianbraquin/hopla/commit/8d8d304c550f30b88385ade2f4b141b0ea5830e6))

## [1.17.0](https://github.com/kilianbraquin/hopla/compare/v1.16.0...v1.17.0) (2026-12-30)


### Features

* create the suggested tasks in the backlog ([#156](https://github.com/kilianbraquin/hopla/issues/156)) ([2430b32](https://github.com/kilianbraquin/hopla/commit/2430b3233ae64c600ea3884faf828f1f56de5cb0))
* handle the task suggestions from the Tasks page ([#152](https://github.com/kilianbraquin/hopla/issues/152)) ([97a1c87](https://github.com/kilianbraquin/hopla/commit/97a1c87ede6ec0a1296fb51e02230feaaed98bbb))
* let agents list tasks by their ids ([#150](https://github.com/kilianbraquin/hopla/issues/150)) ([e8151d0](https://github.com/kilianbraquin/hopla/commit/e8151d0cfe3c480538ad2c80a0f11df1757096fc))
* open the task suggestions from the header of the Tasks page ([#157](https://github.com/kilianbraquin/hopla/issues/157)) ([adac69c](https://github.com/kilianbraquin/hopla/commit/adac69c3fccae54479705979772a6478d759ee76))
* shorten the details of a task suggestion and separate them with a line ([#158](https://github.com/kilianbraquin/hopla/issues/158)) ([9079bee](https://github.com/kilianbraquin/hopla/commit/9079beedf15f7175b12e8cea5d46c98d9de5b693))
* show the icon of a project after its name on the Archive page ([#149](https://github.com/kilianbraquin/hopla/issues/149)) ([5de5660](https://github.com/kilianbraquin/hopla/commit/5de5660976e9b2c5266e7bd144520ded55790de9))
* tell that every suggested task is handled once none is left ([#154](https://github.com/kilianbraquin/hopla/issues/154)) ([76fe832](https://github.com/kilianbraquin/hopla/commit/76fe832353c894841ea87dc6f02464cf7f45b5ba))
* tell what each setting of Jira and GitHub changes and let their task suggestions be disabled ([#155](https://github.com/kilianbraquin/hopla/issues/155)) ([0d6d80a](https://github.com/kilianbraquin/hopla/commit/0d6d80aec806b872d09b76fb8a4fb096bf8a7f98))


### Bug Fixes

* keep the focus in place when a task suggestion leaves by itself ([#159](https://github.com/kilianbraquin/hopla/issues/159)) ([87af8ef](https://github.com/kilianbraquin/hopla/commit/87af8ef3e226a0c88457a5bfacc835ed1015307b))
* keep the new value of a field shown while it is saved ([#153](https://github.com/kilianbraquin/hopla/issues/153)) ([5152f08](https://github.com/kilianbraquin/hopla/commit/5152f08749b713e7fd124bce56d5c63626cdad5b))

## [1.16.0](https://github.com/kilianbraquin/hopla/compare/v1.15.0...v1.16.0) (2026-12-28)


### Features

* give agents the description, links and subtasks of the parent task of a subtask ([#144](https://github.com/kilianbraquin/hopla/issues/144)) ([2b3c927](https://github.com/kilianbraquin/hopla/commit/2b3c927ebfd9640283765f243a2b2ad0ba28a767))
* make the getting started tasks clearer and more welcoming ([#147](https://github.com/kilianbraquin/hopla/issues/147)) ([f200a0c](https://github.com/kilianbraquin/hopla/commit/f200a0c06100084732c935365dc0f69df7428028))
* suggest every repository opened in Claude Code ([#146](https://github.com/kilianbraquin/hopla/issues/146)) ([9ddfaa6](https://github.com/kilianbraquin/hopla/commit/9ddfaa6b053f572bfaa8cb34ebd57e9900da7ee0))
* toggle the backlog with a keyboard shortcut ([#143](https://github.com/kilianbraquin/hopla/issues/143)) ([4567d09](https://github.com/kilianbraquin/hopla/commit/4567d096dee8ce2ef7cf158c685bd77cef9c72e5))


### Bug Fixes

* close the menu of a task that leaves its list ([#145](https://github.com/kilianbraquin/hopla/issues/145)) ([0bdfb82](https://github.com/kilianbraquin/hopla/commit/0bdfb829b98bec7d0dea096bfacd6665168a56db))
* synchronize again after a change made during a synchronization ([#148](https://github.com/kilianbraquin/hopla/issues/148)) ([b660d44](https://github.com/kilianbraquin/hopla/commit/b660d440d7033d5ea0e231bb4764c5e1248afd38))
* synchronize once an integration is enabled or connected ([#141](https://github.com/kilianbraquin/hopla/issues/141)) ([a055dd4](https://github.com/kilianbraquin/hopla/commit/a055dd42b273b84b1f5b309b451223a95626441c))

## [1.15.0](https://github.com/kilianbraquin/hopla/compare/v1.14.0...v1.15.0) (2026-12-28)


### Features

* copy the setup-workflow prompt from the settings ([#133](https://github.com/kilianbraquin/hopla/issues/133)) ([3b32a92](https://github.com/kilianbraquin/hopla/commit/3b32a92ea870984d31963a8e9b3c55ce3f29b4f7))
* let agents list tasks with their description ([#134](https://github.com/kilianbraquin/hopla/issues/134)) ([9926845](https://github.com/kilianbraquin/hopla/commit/992684512b17a3592fa1f0795ea84b5a99e1ca14))
* let agents read, add and remove the working directories of a project ([#131](https://github.com/kilianbraquin/hopla/issues/131)) ([bacad30](https://github.com/kilianbraquin/hopla/commit/bacad308898def5c93572e8731ab961ff1c4ee64))
* offer to create the first projects and tasks when setting up an agent ([#137](https://github.com/kilianbraquin/hopla/issues/137)) ([cab29dc](https://github.com/kilianbraquin/hopla/commit/cab29dc597eaad54b1542b4b611f34999e3912fa))
* recommend a whole workflow when setting up an agent ([#136](https://github.com/kilianbraquin/hopla/issues/136)) ([fba1625](https://github.com/kilianbraquin/hopla/commit/fba1625a868f78ee1ed52ec7964dca8a5e139c2f))
* set up a coding agent from a single getting started task ([#138](https://github.com/kilianbraquin/hopla/issues/138)) ([c725ad5](https://github.com/kilianbraquin/hopla/commit/c725ad5f6259dd4dcd761c053663f27a38c9c714))
* set up any coding agent with two messages to send it ([#135](https://github.com/kilianbraquin/hopla/issues/135)) ([eefaf27](https://github.com/kilianbraquin/hopla/commit/eefaf27c16ac0092b13a97987252a3ff033b4a62))
* title the group of the tasks without a project ([#129](https://github.com/kilianbraquin/hopla/issues/129)) ([326baa9](https://github.com/kilianbraquin/hopla/commit/326baa9b45b8dc212c5d693ee9e236f6eaff9b38))


### Bug Fixes

* limit the width of the parent task title in the task dialog ([#127](https://github.com/kilianbraquin/hopla/issues/127)) ([179ef03](https://github.com/kilianbraquin/hopla/commit/179ef032006c64fe2431c5361a30190fdc50729e))

## [1.14.0](https://github.com/kilianbraquin/hopla/compare/v1.13.0...v1.14.0) (2026-12-27)


### Features

* group tasks under a parent task ([#120](https://github.com/kilianbraquin/hopla/issues/120)) ([7edc9f6](https://github.com/kilianbraquin/hopla/commit/7edc9f6ca2d4ddbf4c898c5e04f083a938aff5dd))


### Bug Fixes

* give the focus back to the project select once the project change of a subtask is confirmed or canceled ([#126](https://github.com/kilianbraquin/hopla/issues/126)) ([b386001](https://github.com/kilianbraquin/hopla/commit/b386001bf651522c2f87e48858607f16a029cd51))
* go through the archived subtasks with the arrows of the task dialog ([#124](https://github.com/kilianbraquin/hopla/issues/124)) ([a9d9ca7](https://github.com/kilianbraquin/hopla/commit/a9d9ca7738e361dc95e2e797018cba570f1ac3a4))
* keep the arrows of the task dialog among the subtasks of a parent task ([#122](https://github.com/kilianbraquin/hopla/issues/122)) ([bb1d704](https://github.com/kilianbraquin/hopla/commit/bb1d704e480e836b5e75d1764d482b97a67adcb6))
* keep the confirmation open when the Enter key changes the project of a subtask ([#125](https://github.com/kilianbraquin/hopla/issues/125)) ([85d1eb1](https://github.com/kilianbraquin/hopla/commit/85d1eb1df878fd398b4a3384112aed46adae81cc))

## [1.13.0](https://github.com/kilianbraquin/hopla/compare/v1.12.1...v1.13.0) (2026-12-26)


### Features

* show the reference of a task in the lists, toggle the backlog and group the archive by day ([#115](https://github.com/kilianbraquin/hopla/issues/115)) ([c4c404f](https://github.com/kilianbraquin/hopla/commit/c4c404f6f4fa50a2f63b476ed68c6e1392c565af))
* title a task created from a pull request as its review ([#117](https://github.com/kilianbraquin/hopla/issues/117)) ([f6225d6](https://github.com/kilianbraquin/hopla/commit/f6225d62d99fba10ba8ce92db5a06d65d1dae078))


### Bug Fixes

* give the focus back to what opened a dialog when it closes ([#113](https://github.com/kilianbraquin/hopla/issues/113)) ([8006242](https://github.com/kilianbraquin/hopla/commit/8006242447c1850e1ceb7ca34a476ece15598952))

## [1.12.1](https://github.com/kilianbraquin/hopla/compare/v1.12.0...v1.12.1) (2026-12-26)


### Bug Fixes

* keep the Jira connection form and the data already read when a read fails ([#112](https://github.com/kilianbraquin/hopla/issues/112)) ([65ec833](https://github.com/kilianbraquin/hopla/commit/65ec8332cc13bdf3cffd926d9996771467f39e06))
* keep the text being edited when a read fails or its field is removed ([#109](https://github.com/kilianbraquin/hopla/issues/109)) ([fb8fb78](https://github.com/kilianbraquin/hopla/commit/fb8fb7856a80ed942b98d2b095f6baa03e2637f2))
* tell a passing failure of Jira or GitHub from a wrong setting ([#111](https://github.com/kilianbraquin/hopla/issues/111)) ([3ae2b59](https://github.com/kilianbraquin/hopla/commit/3ae2b595009c46bc96ad6798681c88f2f8da6528))

## [1.12.0](https://github.com/kilianbraquin/hopla/compare/v1.11.1...v1.12.0) (2026-12-25)


### Features

* highlight the links that have news in the dialog of a task ([#95](https://github.com/kilianbraquin/hopla/issues/95)) ([a210772](https://github.com/kilianbraquin/hopla/commit/a210772918439e240b49f9c4161943bd922d1fca))
* keep the current page when a task is opened or created ([#93](https://github.com/kilianbraquin/hopla/issues/93)) ([57664cf](https://github.com/kilianbraquin/hopla/commit/57664cf3369e31b7eac99e1bedc84fa3111ca54b))
* replace the todo status of a task with a next status ([#100](https://github.com/kilianbraquin/hopla/issues/100)) ([5e54280](https://github.com/kilianbraquin/hopla/commit/5e54280fdb3ce263fcdbe55d3adf9aa6d0d2c3fb))
* search the archived tasks from the Archive page ([#96](https://github.com/kilianbraquin/hopla/issues/96)) ([0ab8b8d](https://github.com/kilianbraquin/hopla/commit/0ab8b8d9903f1e9cc830e2f5dc88128704baf62e))
* show the address of a web page under its title ([#91](https://github.com/kilianbraquin/hopla/issues/91)) ([7c11875](https://github.com/kilianbraquin/hopla/commit/7c1187549f8921572e00be2995c065f212ceb83c))
* tell the page of a link and show its address ([#94](https://github.com/kilianbraquin/hopla/issues/94)) ([483dea8](https://github.com/kilianbraquin/hopla/commit/483dea8ee3be3add2d792796a2be1b5c7f4f94ea))


### Bug Fixes

* close the mobile sidebar when creating a project or a tag ([#106](https://github.com/kilianbraquin/hopla/issues/106)) ([42c36ad](https://github.com/kilianbraquin/hopla/commit/42c36ad0b8b93775776c904e431e9481872ca2ba))
* correct minor defects of the settings, the dialogs and the links ([#97](https://github.com/kilianbraquin/hopla/issues/97)) ([46e73e4](https://github.com/kilianbraquin/hopla/commit/46e73e40b199fff6c632b0b22499023b579e495d))
* find a task whatever the accents and the order of the words ([#99](https://github.com/kilianbraquin/hopla/issues/99)) ([61ec9e9](https://github.com/kilianbraquin/hopla/commit/61ec9e9cfb700a37b8048bf039808cebd37ab879))
* read the settings stored before an integration or a view was added ([#101](https://github.com/kilianbraquin/hopla/issues/101)) ([5273515](https://github.com/kilianbraquin/hopla/commit/527351587df0d496163a9777466a7086c4254a99))
* refuse a link that leads to a private network ([#102](https://github.com/kilianbraquin/hopla/issues/102)) ([7f7d3de](https://github.com/kilianbraquin/hopla/commit/7f7d3decc5ed68b1cf58a482e8cf822bcc331a93))
* refuse a link to an IPv6 address that is not public ([#105](https://github.com/kilianbraquin/hopla/issues/105)) ([d0260d0](https://github.com/kilianbraquin/hopla/commit/d0260d084eb05e873e2fc98b33d2a20f3379dcf4))
* show an unreachable integration the same way across the settings ([#98](https://github.com/kilianbraquin/hopla/issues/98)) ([2b3a831](https://github.com/kilianbraquin/hopla/commit/2b3a831f42b3370de5b4062841933fea0758897d))

## [1.11.1](https://github.com/kilianbraquin/hopla/compare/v1.11.0...v1.11.1) (2026-12-23)


### Bug Fixes

* keep the page of a link when its service is unreachable ([#89](https://github.com/kilianbraquin/hopla/issues/89)) ([f7999a4](https://github.com/kilianbraquin/hopla/commit/f7999a4211031de6298d36007059affe825a0c8f))
* read and save the data without a network connection ([#87](https://github.com/kilianbraquin/hopla/issues/87)) ([38918e9](https://github.com/kilianbraquin/hopla/commit/38918e9374f46e4bf6dc7093d6cfe13d324bf8c5))
* show the current checks of a pull request, merged and closed ones included ([#88](https://github.com/kilianbraquin/hopla/issues/88)) ([51273ad](https://github.com/kilianbraquin/hopla/commit/51273ad93c4a60f36c514e36cb73b90636d1dbfa))
* show the latest checks of a pull request when its task opens ([#84](https://github.com/kilianbraquin/hopla/issues/84)) ([51af29f](https://github.com/kilianbraquin/hopla/commit/51af29fa0e0c7502ba3d417f1ab4fe4fdb7f64da))
* start the backend after an interrupted write or a failed daily backup ([#86](https://github.com/kilianbraquin/hopla/issues/86)) ([29bc988](https://github.com/kilianbraquin/hopla/commit/29bc98841e83146e87e5d01bc28b719cfeb08421))
* widen the gaps between the title and the status filter of the task lists ([#82](https://github.com/kilianbraquin/hopla/issues/82)) ([30bb799](https://github.com/kilianbraquin/hopla/commit/30bb799a882bfba0377cc0dc77914febfc1dd362))

## [1.11.0](https://github.com/kilianbraquin/hopla/compare/v1.10.0...v1.11.0) (2026-12-23)


### Features

* keep the checks of an open pull request visible in the dialog of its task ([#74](https://github.com/kilianbraquin/hopla/issues/74)) ([9ef5d50](https://github.com/kilianbraquin/hopla/commit/9ef5d50245ee9b2323907a51b1b329107811d3d6))
* recommend installing Hopla as an application ([#76](https://github.com/kilianbraquin/hopla/issues/76)) ([b1ba31c](https://github.com/kilianbraquin/hopla/commit/b1ba31ce25cce9441ebebc3c5df4f4fb8858e7d7))
* replace the getting started guide with tasks ([#75](https://github.com/kilianbraquin/hopla/issues/75)) ([f0ab7d5](https://github.com/kilianbraquin/hopla/commit/f0ab7d5a173261db7cb566352ba50b79e4d06b32))


### Bug Fixes

* clarify the texts of the getting started tasks ([#77](https://github.com/kilianbraquin/hopla/issues/77)) ([7351544](https://github.com/kilianbraquin/hopla/commit/73515448aab3e05ca4783c38b3a69de879eedf0d))
* hide the synchronization failure of a disabled integration ([#79](https://github.com/kilianbraquin/hopla/issues/79)) ([b928dc5](https://github.com/kilianbraquin/hopla/commit/b928dc543ef7cba971d66e9dd8c36bdad324843f))
* keep the latest status of a link once its task is archived ([#81](https://github.com/kilianbraquin/hopla/issues/81)) ([44522d2](https://github.com/kilianbraquin/hopla/commit/44522d24ca87161da4f8da6837a9e9ba96fee9a7))
* make the status filter of the task lists less prominent ([#73](https://github.com/kilianbraquin/hopla/issues/73)) ([a340546](https://github.com/kilianbraquin/hopla/commit/a340546b8183a9c5c1aed019e6f072a477e26c63))
* move the empty links of a task to its properties ([#78](https://github.com/kilianbraquin/hopla/issues/78)) ([fe7dbff](https://github.com/kilianbraquin/hopla/commit/fe7dbffbcf652ae71bc43f8cf5d64d97c8ac857b))
* open an integration without a flash of its row when enabling it ([#69](https://github.com/kilianbraquin/hopla/issues/69)) ([4f5cc49](https://github.com/kilianbraquin/hopla/commit/4f5cc49372ee86f253d796c92134691da45d146e))
* stop showing the checks of a previous commit as the current ones ([#80](https://github.com/kilianbraquin/hopla/issues/80)) ([a7a797e](https://github.com/kilianbraquin/hopla/commit/a7a797ebd29d0a357b889f5f03debbf5979ca018))
* tell the signals of a link in its task dialog as the lists do ([#72](https://github.com/kilianbraquin/hopla/issues/72)) ([db2fc20](https://github.com/kilianbraquin/hopla/commit/db2fc2005f0033b211191e9c75e19412e73b3aed))

## [1.10.0](https://github.com/kilianbraquin/hopla/compare/v1.9.0...v1.10.0) (2026-12-23)


### Features

* filter the tasks of a view by status in one click ([#58](https://github.com/kilianbraquin/hopla/issues/58)) ([1f09820](https://github.com/kilianbraquin/hopla/commit/1f0982007d83829faeb82b18322616303f8862f2))
* make the project headers stand out from their tasks ([#61](https://github.com/kilianbraquin/hopla/issues/61)) ([f230006](https://github.com/kilianbraquin/hopla/commit/f23000624f6c2fce57f17d506b9a834592747c5b))
* remove the hover cards of the jira and github links ([#62](https://github.com/kilianbraquin/hopla/issues/62)) ([1408d65](https://github.com/kilianbraquin/hopla/commit/1408d6565f6f7aa3ca018be9d4fc3e2afafb765b))
* remove the new session action from the context menu of a project ([#59](https://github.com/kilianbraquin/hopla/issues/59)) ([48be042](https://github.com/kilianbraquin/hopla/commit/48be042fa0ffad176b63774637dccf04a0655f98))
* show the links of a task in a single list ([#64](https://github.com/kilianbraquin/hopla/issues/64)) ([0cee188](https://github.com/kilianbraquin/hopla/commit/0cee1886e6e81120b02aee5f7d42a78ff70648cc))
* show the signals of a task by ticket and pull request ([#65](https://github.com/kilianbraquin/hopla/issues/65)) ([c8f97cd](https://github.com/kilianbraquin/hopla/commit/c8f97cd6483ade096c78583ef28772f42ee1f2c8))


### Bug Fixes

* keep the title bar in place during a pinch zoom ([#66](https://github.com/kilianbraquin/hopla/issues/66)) ([cd779dd](https://github.com/kilianbraquin/hopla/commit/cd779dd176be142bf61be31fac5ccd30853ef1c1))
* show the github labels in french in the french interface ([#67](https://github.com/kilianbraquin/hopla/issues/67)) ([f77aa51](https://github.com/kilianbraquin/hopla/commit/f77aa51d6d1057793ece57b985137685a0c8cac1))

## [1.9.0](https://github.com/kilianbraquin/hopla/compare/v1.8.0...v1.9.0) (2026-12-22)


### Features

* show the links of a task as cards with their status ([#47](https://github.com/kilianbraquin/hopla/issues/47)) ([f15f8dc](https://github.com/kilianbraquin/hopla/commit/f15f8dc1a838834254242e26256f764eddd54a13))
* split the settings into tabs with a page per project and integration ([#46](https://github.com/kilianbraquin/hopla/issues/46)) ([cf070bc](https://github.com/kilianbraquin/hopla/commit/cf070bc752c72573185e292c39fdbfa5a8aa1e49))


### Bug Fixes

* refuse a Claude Code actor without the id of its session ([#53](https://github.com/kilianbraquin/hopla/issues/53)) ([37f5bc2](https://github.com/kilianbraquin/hopla/commit/37f5bc2600165b3399ff49f9811ccdd2efe6beab))
* show the latest status of a link in the dialog of a task ([#52](https://github.com/kilianbraquin/hopla/issues/52)) ([dbcd06a](https://github.com/kilianbraquin/hopla/commit/dbcd06a0c1826378e79b9ec1972a3b3dbb8c4086))
* show the status of a link by its name alone in the dialog of a task ([#49](https://github.com/kilianbraquin/hopla/issues/49)) ([ef52bda](https://github.com/kilianbraquin/hopla/commit/ef52bda1baadab9980750ae30ac09f3b4c87f0a4))

## [1.8.0](https://github.com/kilianbraquin/hopla/compare/v1.7.0...v1.8.0) (2026-12-20)


### Features

* cover more of the workflow in the setup-workflow prompt ([#43](https://github.com/kilianbraquin/hopla/issues/43)) ([ce804e0](https://github.com/kilianbraquin/hopla/commit/ce804e0547d4d6c61cf333d4edfdb91ef509d753))
* show in the settings when a newer version of hopla is available ([#45](https://github.com/kilianbraquin/hopla/issues/45)) ([ed4b944](https://github.com/kilianbraquin/hopla/commit/ed4b944cd5307c0c00034f7a98168669cb779d72))

## [1.7.0](https://github.com/kilianbraquin/hopla/compare/v1.6.0...v1.7.0) (2026-12-20)


### Features

* lay out the dialog of a task with a panel of cards ([#42](https://github.com/kilianbraquin/hopla/issues/42)) ([d42dac7](https://github.com/kilianbraquin/hopla/commit/d42dac7dd5fbcfa1b2321c3a9d2778a91bb900a6))
* tell the signals of a link in the dialog of a task as its row does ([#40](https://github.com/kilianbraquin/hopla/issues/40)) ([a1d2e44](https://github.com/kilianbraquin/hopla/commit/a1d2e446e23bb640ece7b29f7004bf9cc4351703))

## [1.6.0](https://github.com/kilianbraquin/hopla/compare/v1.5.0...v1.6.0) (2026-12-20)


### Features

* create a task in the backlog unless a status is given ([#37](https://github.com/kilianbraquin/hopla/issues/37)) ([44f2444](https://github.com/kilianbraquin/hopla/commit/44f2444a61e9512b6421432da18fdc2125f28038))

## [1.5.0](https://github.com/kilianbraquin/hopla/compare/v1.4.0...v1.5.0) (2026-12-20)


### Features

* create a task in the project of the current page from the new task dialog ([#31](https://github.com/kilianbraquin/hopla/issues/31)) ([0481935](https://github.com/kilianbraquin/hopla/commit/048193539f87ef18c3e208080e91249493984193))
* keep the inbox for the task suggestions ([#35](https://github.com/kilianbraquin/hopla/issues/35)) ([105a23c](https://github.com/kilianbraquin/hopla/commit/105a23c57b39709ac1355d31a19d80622731974d))
* order the task lists by status then recent activity ([#32](https://github.com/kilianbraquin/hopla/issues/32)) ([62d2b16](https://github.com/kilianbraquin/hopla/commit/62d2b1620feccfe787e57fc9221d8866ba13e40a))
* remove the subtasks ([#29](https://github.com/kilianbraquin/hopla/issues/29)) ([84f9b82](https://github.com/kilianbraquin/hopla/commit/84f9b828ccd434e7055dfced8fb907fabb464b9c))
* replace the waiting status of a task with a backlog status ([#33](https://github.com/kilianbraquin/hopla/issues/33)) ([bbc8a13](https://github.com/kilianbraquin/hopla/commit/bbc8a135ba97063b5d58a85d9d8551b143c67659))
* tell the signals of a task on its row and mark them as seen when its dialog opens ([#34](https://github.com/kilianbraquin/hopla/issues/34)) ([27aa290](https://github.com/kilianbraquin/hopla/commit/27aa290a28d3f631e344fc1c1f41ed18cf3c0171))


### Bug Fixes

* show in the dialog of a task the status its signals come from ([#36](https://github.com/kilianbraquin/hopla/issues/36)) ([2d6121c](https://github.com/kilianbraquin/hopla/commit/2d6121ce651f0f5e51e4afaf40f715f63c1f89b1))

## [1.4.0](https://github.com/kilianbraquin/hopla/compare/v1.3.0...v1.4.0) (2026-12-19)


### Features

* choose which signals the inbox shows ([#16](https://github.com/kilianbraquin/hopla/issues/16)) ([8bef4b9](https://github.com/kilianbraquin/hopla/commit/8bef4b9c6febb8cf1c01392a928171b1d318d904))
* list the tasks of a pull request when the search is its number ([#25](https://github.com/kilianbraquin/hopla/issues/25)) ([36ebaff](https://github.com/kilianbraquin/hopla/commit/36ebaff88ef9213419550a6ff1b6bf462b60770c))
* mark the signaled tasks in the rows of the task lists ([#13](https://github.com/kilianbraquin/hopla/issues/13)) ([cd66dcc](https://github.com/kilianbraquin/hopla/commit/cd66dcc2774a36abe2c17678490e0cdf11aa9c0a))
* show one section of the settings at a time ([#26](https://github.com/kilianbraquin/hopla/issues/26)) ([a204fd2](https://github.com/kilianbraquin/hopla/commit/a204fd281d409ff6e8ab12b8de3978bcc52e9c99))
* show the version of Hopla in the settings ([#19](https://github.com/kilianbraquin/hopla/issues/19)) ([38b516f](https://github.com/kilianbraquin/hopla/commit/38b516f4e90d160bd14a98307fb227c2f86f289e))
* signal the checks of a pull request in the inbox ([#20](https://github.com/kilianbraquin/hopla/issues/20)) ([cc3c0f8](https://github.com/kilianbraquin/hopla/commit/cc3c0f871a594d71794eba3476fbc0362577bd9d))
* suggest the pull requests whose review is asked of you ([#21](https://github.com/kilianbraquin/hopla/issues/21)) ([c9de4d6](https://github.com/kilianbraquin/hopla/commit/c9de4d610392aaba8c88a2ae06d54442595798e5))


### Bug Fixes

* read the gh token once per synchronization and share its login shell search ([#23](https://github.com/kilianbraquin/hopla/issues/23)) ([0134a12](https://github.com/kilianbraquin/hopla/commit/0134a12b206187d7ef490cbb2f1e27446f6d518a))
* reword the title of the inbox signals in the settings ([#18](https://github.com/kilianbraquin/hopla/issues/18)) ([93d39f0](https://github.com/kilianbraquin/hopla/commit/93d39f0cc8cd5127a2237200ef5eb1392875ed69))
* rewrite the interface texts in plain language ([#17](https://github.com/kilianbraquin/hopla/issues/17)) ([308c4b9](https://github.com/kilianbraquin/hopla/commit/308c4b90a53287c44aff6dcac893aff80ca40ac0))
* show the loading github and jira links with the layout of the loaded ones ([#27](https://github.com/kilianbraquin/hopla/issues/27)) ([b3fd9d0](https://github.com/kilianbraquin/hopla/commit/b3fd9d0471d4fafa6b573d2732317a4deaec8f23))

## [1.3.0](https://github.com/kilianbraquin/hopla/compare/v1.2.0...v1.3.0) (2026-12-19)


### Features

* edit the description of the projects from the settings ([#12](https://github.com/kilianbraquin/hopla/issues/12)) ([03b0075](https://github.com/kilianbraquin/hopla/commit/03b0075bd83af006940e6ff156699a678f91d23d))
* show the signals of the inbox with the same badge as the links of a task ([#11](https://github.com/kilianbraquin/hopla/issues/11)) ([0218658](https://github.com/kilianbraquin/hopla/commit/0218658bb16287c21c250e7805e51789f0373b57))
* show the status and the signals of a link as badges under its summary ([#9](https://github.com/kilianbraquin/hopla/issues/9)) ([6e2f122](https://github.com/kilianbraquin/hopla/commit/6e2f12204fe89959e534c89f0dec4d2db62e12b3))

## [1.2.0](https://github.com/kilianbraquin/hopla/compare/v1.1.0...v1.2.0) (2026-12-19)


### Features

* show the address of the MCP server as inline code to copy in the setup of an agent ([#7](https://github.com/kilianbraquin/hopla/issues/7)) ([dd5d4ff](https://github.com/kilianbraquin/hopla/commit/dd5d4ff557b5b9a5d687f96b5625757c9458609e))

## [1.1.0](https://github.com/kilianbraquin/hopla/compare/v1.0.0...v1.1.0) (2026-12-19)


### Features

* find the gh CLI through the PATH of the login shell ([#5](https://github.com/kilianbraquin/hopla/issues/5)) ([9b97bdb](https://github.com/kilianbraquin/hopla/commit/9b97bdb76dd47f88c51d292865614a348757af31))

## 1.0.0 (2026-12-19)


### Features

* add an open command that opens the client ([38b37b1](https://github.com/kilianbraquin/hopla/commit/38b37b1b20f6c460fe0d3efb977bfc88459298b9))
* guide a new user through the setup of their coding agent ([689b099](https://github.com/kilianbraquin/hopla/commit/689b099b5f4872db70f6d50ab64243286e19f1f0))
* return the version from /health ([fcf2d8c](https://github.com/kilianbraquin/hopla/commit/fcf2d8c5a463f04d776194bdf9952c2956499537))
* warn when the backend starts on an untested major of node ([c5c8c2f](https://github.com/kilianbraquin/hopla/commit/c5c8c2f853a0e986995c0c9692357a00317b3ec2))


### Bug Fixes

* align the add buttons, the counts and the logo of the sidebar ([c20af61](https://github.com/kilianbraquin/hopla/commit/c20af61370ddde52259e76efdedfb7bf0390c0c9))
* give the body the background of the sidebar ([25a6379](https://github.com/kilianbraquin/hopla/commit/25a6379e918568df4c8e9adfec1c8328e88c219a))
* read the title of a claude code session in the order of its sdk ([3fd016b](https://github.com/kilianbraquin/hopla/commit/3fd016bd5167ac119f6a105434b293cc46ce85c6))
* show the sidebar navigation once its data are loaded ([ae70515](https://github.com/kilianbraquin/hopla/commit/ae70515ad0f491a80c9789468e8e6be0e75bc622))
