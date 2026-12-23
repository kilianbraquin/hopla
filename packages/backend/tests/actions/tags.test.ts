import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import {
  ActorNotFoundError,
  TagAlreadyExistsError,
  TagNotFoundError,
  TagPositionOutOfRangeError,
  TaskNotFoundError,
} from "../../src/actions/errors.ts";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import {
  assignTag,
  createTag,
  deleteTag,
  listTags,
  moveTag,
  renameTag,
  unassignTag,
} from "../../src/actions/tags.ts";
import { createTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { actorIdsThatChangedTask } from "./actors-that-changed-task.ts";
import { openTestDatabase } from "../test-database.ts";

let database: Database;
let taskId: number;

beforeEach(() => {
  database = openTestDatabase();
  taskId = createTask(database, { actorId: "agent-00000001", title: "Ship the feature" });
});

function listTagIds(): number[] {
  return listTags(database).map((tag) => tag.id);
}

test("tags are listed in the order they were created", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000002", name: "bug" });

  expect(listTags(database)).toEqual([
    { id: refactoringId, name: "refactoring" },
    { id: bugId, name: "bug" },
  ]);
});

test("a tag is moved up and down the list of tags without a change to its tasks", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const urgentId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId: urgentId });

  moveTag(database, { actorId: "agent-00000002", tagId: urgentId, position: 0 });
  expect(listTagIds()).toEqual([urgentId, refactoringId, bugId]);

  moveTag(database, { actorId: "agent-00000002", tagId: urgentId, position: 1 });
  expect(listTagIds()).toEqual([refactoringId, urgentId, bugId]);

  moveTag(database, { actorId: "agent-00000002", tagId: refactoringId, position: 2 });
  expect(listTagIds()).toEqual([urgentId, bugId, refactoringId]);
  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("the tags of a task follow the order of the tags, whatever the order they were put on it", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId: bugId });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId: refactoringId });
  expect(getTask(database, { taskId }).tags.map((tag) => tag.id)).toEqual([refactoringId, bugId]);

  moveTag(database, { actorId: "agent-00000001", tagId: bugId, position: 0 });

  expect(getTask(database, { taskId }).tags.map((tag) => tag.id)).toEqual([bugId, refactoringId]);
});

test("moving a tag to the position it has leaves the list as it is", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  moveTag(database, { actorId: "agent-00000001", tagId: bugId, position: 1 });

  expect(listTagIds()).toEqual([refactoringId, bugId]);
});

test("a tag cannot be moved past the last position or to a negative one", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  expect(() =>
    moveTag(database, { actorId: "agent-00000001", tagId: refactoringId, position: 2 }),
  ).toThrow(TagPositionOutOfRangeError);
  expect(() =>
    moveTag(database, { actorId: "agent-00000001", tagId: refactoringId, position: -1 }),
  ).toThrow(ZodError);
  expect(listTagIds()).toEqual([refactoringId, bugId]);
});

test("a tag that does not exist and an unknown actor cannot move a tag", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  expect(() => moveTag(database, { actorId: "agent-00000001", tagId: 42, position: 0 })).toThrow(
    TagNotFoundError,
  );
  expect(() => moveTag(database, { actorId: "agent-99999999", tagId: bugId, position: 0 })).toThrow(
    ActorNotFoundError,
  );
  expect(listTagIds()).toEqual([refactoringId, bugId]);
});

test("a tag created after a deletion goes last and the tags left are still moved", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const urgentId = createTag(database, { actorId: "agent-00000001", name: "urgent" });

  deleteTag(database, { actorId: "agent-00000001", tagId: refactoringId });
  const scopingId = createTag(database, { actorId: "agent-00000001", name: "scoping" });
  expect(listTagIds()).toEqual([bugId, urgentId, scopingId]);

  moveTag(database, { actorId: "agent-00000001", tagId: scopingId, position: 1 });
  expect(listTagIds()).toEqual([bugId, scopingId, urgentId]);
});

test("deleting a tag closes the gap it leaves, so that the last one left is still moved", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const urgentId = createTag(database, { actorId: "agent-00000001", name: "urgent" });

  deleteTag(database, { actorId: "agent-00000001", tagId: refactoringId });
  moveTag(database, { actorId: "agent-00000001", tagId: urgentId, position: 0 });

  expect(listTagIds()).toEqual([urgentId, bugId]);
});

test("two tags cannot have the same name", () => {
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  expect(() => createTag(database, { actorId: "agent-00000001", name: " bug " })).toThrow(
    new TagAlreadyExistsError(bugId, "bug"),
  );
  expect(listTags(database)).toHaveLength(1);
});

test("a tag cannot have an empty name", () => {
  expect(() => createTag(database, { actorId: "agent-00000001", name: " " })).toThrow(ZodError);
});

test("a tag is renamed and stays on its tasks without a change to them", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId });

  renameTag(database, { actorId: "agent-00000002", tagId, name: "defect" });

  expect(listTags(database)).toEqual([{ id: tagId, name: "defect" }]);
  expect(getTask(database, { taskId }).tags).toEqual([{ id: tagId, name: "defect" }]);
  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a tag cannot take the name of another tag, and keeps its own name", () => {
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const defectId = createTag(database, { actorId: "agent-00000001", name: "defect" });

  expect(() =>
    renameTag(database, { actorId: "agent-00000001", tagId: defectId, name: "bug" }),
  ).toThrow(new TagAlreadyExistsError(bugId, "bug"));

  renameTag(database, { actorId: "agent-00000001", tagId: bugId, name: "bug" });
  expect(listTags(database)).toEqual([
    { id: bugId, name: "bug" },
    { id: defectId, name: "defect" },
  ]);
});

test("a tag that does not exist cannot be renamed", () => {
  expect(() => renameTag(database, { actorId: "agent-00000001", tagId: 42, name: "bug" })).toThrow(
    TagNotFoundError,
  );
});

test("a task carries several tags, each recorded with the actor id", () => {
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  assignTag(database, { actorId: "agent-00000002", taskId, tagId: refactoringId });
  assignTag(database, { actorId: "agent-00000002", taskId, tagId: bugId });

  expect(getTask(database, { taskId }).tags).toEqual([
    { id: refactoringId, name: "refactoring" },
    { id: bugId, name: "bug" },
  ]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("a tag is put on several tasks", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const otherTaskId = createTask(database, { actorId: "agent-00000001", title: "Fix the export" });

  assignTag(database, { actorId: "agent-00000001", taskId, tagId });
  assignTag(database, { actorId: "agent-00000001", taskId: otherTaskId, tagId });

  expect(getTask(database, { taskId }).tags).toEqual([{ id: tagId, name: "bug" }]);
  expect(getTask(database, { taskId: otherTaskId }).tags).toEqual([{ id: tagId, name: "bug" }]);
});

test("assigning a tag the task already carries records no change", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId });

  assignTag(database, { actorId: "agent-00000002", taskId, tagId });

  expect(getTask(database, { taskId }).tags).toHaveLength(1);
  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a task cannot be assigned a tag that does not exist", () => {
  expect(() => assignTag(database, { actorId: "agent-00000001", taskId, tagId: 42 })).toThrow(
    TagNotFoundError,
  );
  expect(getTask(database, { taskId }).tags).toEqual([]);
});

test("a tag is taken off a task and recorded with the actor id, and the tag is kept", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId });

  unassignTag(database, { actorId: "agent-00000002", taskId, tagId });

  expect(getTask(database, { taskId }).tags).toEqual([]);
  expect(listTags(database)).toEqual([{ id: tagId, name: "bug" }]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("taking off a tag the task does not carry records no change", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  unassignTag(database, { actorId: "agent-00000002", taskId, tagId });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a tag that does not exist cannot be taken off a task", () => {
  expect(() => unassignTag(database, { actorId: "agent-00000001", taskId, tagId: 42 })).toThrow(
    TagNotFoundError,
  );
});

test("a deleted tag is taken off the tasks that carried it, without a change to them", () => {
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const urgentId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  const reportTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    tagIds: [bugId, urgentId],
  });
  const slidesTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Prepare the slides",
    status: "DONE",
    tagIds: [bugId],
  });

  deleteTag(database, { actorId: "agent-00000002", tagId: bugId });

  expect(listTags(database)).toEqual([{ id: urgentId, name: "urgent" }]);
  expect(getTask(database, { taskId: reportTaskId }).tags).toEqual([
    { id: urgentId, name: "urgent" },
  ]);
  expect(getTask(database, { taskId: slidesTaskId }).tags).toEqual([]);
  expect(actorIdsThatChangedTask(database, reportTaskId)).toEqual(["agent-00000001"]);
  expect(actorIdsThatChangedTask(database, slidesTaskId)).toEqual(["agent-00000001"]);
});

test("the name of a deleted tag can be given to a new tag, which the tasks of the deleted one do not carry", () => {
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId: bugId });
  deleteTag(database, { actorId: "agent-00000001", tagId: bugId });

  const newBugId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  expect(newBugId).toBeGreaterThan(bugId);
  expect(getTask(database, { taskId }).tags).toEqual([]);
});

test("a tag that does not exist cannot be deleted", () => {
  expect(() => deleteTag(database, { actorId: "agent-00000001", tagId: 42 })).toThrow(
    TagNotFoundError,
  );
});

test("a tag cannot be put on or taken off a task that does not exist", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  expect(() => assignTag(database, { actorId: "agent-00000001", taskId: 42, tagId })).toThrow(
    TaskNotFoundError,
  );
  expect(() => unassignTag(database, { actorId: "agent-00000001", taskId: 42, tagId })).toThrow(
    TaskNotFoundError,
  );
});

test("an unknown actor cannot write a tag, even when the write changes nothing", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "bug" });

  expect(() => createTag(database, { actorId: "unknown", name: "defect" })).toThrow(
    ActorNotFoundError,
  );
  expect(() => renameTag(database, { actorId: "unknown", tagId, name: "bug" })).toThrow(
    ActorNotFoundError,
  );
  expect(() => assignTag(database, { actorId: "unknown", taskId, tagId })).toThrow(
    ActorNotFoundError,
  );
  expect(() => unassignTag(database, { actorId: "unknown", taskId, tagId })).toThrow(
    ActorNotFoundError,
  );
  expect(() => deleteTag(database, { actorId: "unknown", tagId })).toThrow(ActorNotFoundError);
  expect(listTags(database)).toEqual([{ id: tagId, name: "bug" }]);
});

test("a task is created with its tags", () => {
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });

  const taggedTaskId = createTask(database, {
    actorId: "agent-00000002",
    title: "Fix the export",
    tagIds: [refactoringId, bugId],
  });

  expect(getTask(database, { taskId: taggedTaskId }).tags).toEqual([
    { id: bugId, name: "bug" },
    { id: refactoringId, name: "refactoring" },
  ]);
});

test("a task is not created with a tag that does not exist", () => {
  expect(() =>
    createTask(database, { actorId: "agent-00000001", title: "Fix the export", tagIds: [42] }),
  ).toThrow(TagNotFoundError);
  expect(listTasks(database, {})).toHaveLength(1);
});

test("tasks are listed with their tags and filtered on a tag", () => {
  const bugId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const refactoringId = createTag(database, { actorId: "agent-00000001", name: "refactoring" });
  assignTag(database, { actorId: "agent-00000001", taskId, tagId: bugId });
  const untaggedTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
  });

  expect(listTasks(database, {})).toMatchObject([
    { id: untaggedTaskId, tags: [] },
    { id: taskId, tags: [{ id: bugId, name: "bug" }] },
  ]);
  expect(listTasks(database, { tagId: bugId })).toMatchObject([{ id: taskId }]);
  expect(listTasks(database, { tagId: refactoringId })).toEqual([]);
});

test("tasks cannot be filtered on a tag that does not exist", () => {
  expect(() => listTasks(database, { tagId: 42 })).toThrow(TagNotFoundError);
});
