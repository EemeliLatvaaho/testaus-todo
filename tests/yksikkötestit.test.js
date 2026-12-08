import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  loadTasks,
  saveTasks,
  generateId,
  escapeHtml,
  statusLabel,
  sortTasks,
  createTask,
  updateTask,
  toggleTaskCompletion,
} from "../public/taskStore.js";

function createStorageMock() {
  let store = {};
  return {
    getItem: vi.fn((key) => (key in store ? store[key] : null)),
    setItem: vi.fn((key, value) => {
      store[key] = String(value);
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
}

describe("taskStore – yksikkötestit", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createStorageMock());
  });

  it("lataa ja tallentaa tehtävät localStorageen sekä palauttaa [] virheellisestä datasta", () => {
    expect(loadTasks()).toEqual([]);

    const sample = [
      {
        id: "t_1",
        topic: "Testi",
        priority: "medium",
        status: "todo",
        description: "Kuvaus",
        completed: false,
        createdAt: 1000,
        updatedAt: 1000,
      },
    ];

    saveTasks(sample);
    expect(loadTasks()).toEqual(sample);

    localStorage.setItem("todo_tasks_v1", "{not-valid-json");
    expect(loadTasks()).toEqual([]);
  });

  it("luo t_-alkuisen tunnisteen ja pakenee HTML-erikoismerkit (XSS-suoja)", () => {
    const id = generateId();
    expect(id).toMatch(/^t_/);

    const escaped = escapeHtml(`<script>alert("x")</script> & 'test'`);
    expect(escaped).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#039;test&#039;"
    );
  });

  it("palauttaa tilojen selkokieliset nimet ja tuntemattoman tilan sellaisenaan", () => {
    expect(statusLabel("todo")).toBe("To do");
    expect(statusLabel("in-progress")).toBe("In progress");
    expect(statusLabel("blocked")).toBe("Blocked");
    expect(statusLabel("done")).toBe("Done");
    expect(statusLabel("custom-status")).toBe("custom-status");
  });

  it("järjestää tehtävät (kesken ennen valmiita, prioriteetti, uusin ensin) mutatoimatta alkuperäistä listaa", () => {
    const t1 = createTask(
      { topic: "Vanha high", priority: "high", status: "todo", description: "" },
      100
    );
    const t2 = createTask(
      { topic: "Uusi high", priority: "high", status: "todo", description: "" },
      200
    );
    const t3 = createTask(
      { topic: "Low", priority: "low", status: "todo", description: "" },
      300
    );
    const t4 = createTask(
      { topic: "Valmis high", priority: "high", status: "done", description: "" },
      400
    );

    const original = [t4, t3, t1, t2];
    const sorted = sortTasks(original);

    expect(original.map((t) => t.id)).toEqual([t4.id, t3.id, t1.id, t2.id]);
    expect(sorted.map((t) => t.id)).toEqual([t2.id, t1.id, t3.id, t4.id]);
  });

  it("luo, päivittää ja vaihtaa tehtävän valmistumistilan oikein", () => {
    const created = createTask(
      {
        topic: "Tehtävä 1",
        priority: "high",
        status: "todo",
        description: "Alku",
      },
      1000
    );
    expect(created.completed).toBe(false);
    expect(created.createdAt).toBe(1000);
    expect(created.updatedAt).toBe(1000);

    const updated = updateTask(
      created,
      {
        topic: "Tehtävä 1 (päivitetty)",
        priority: "high",
        status: "done",
        description: "Valmis",
      },
      2000
    );
    expect(updated.topic).toBe("Tehtävä 1 (päivitetty)");
    expect(updated.status).toBe("done");
    expect(updated.completed).toBe(true);
    expect(updated.updatedAt).toBe(2000);

    const toggledOff = toggleTaskCompletion(updated, 3000);
    expect(toggledOff.completed).toBe(false);
    expect(toggledOff.status).toBe("todo");
    expect(toggledOff.updatedAt).toBe(3000);

    const toggledOn = toggleTaskCompletion(toggledOff, 4000);
    expect(toggledOn.completed).toBe(true);
    expect(toggledOn.status).toBe("done");
    expect(toggledOn.updatedAt).toBe(4000);
  });
});