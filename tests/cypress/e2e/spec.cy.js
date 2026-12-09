describe("TODO-sovellus – E2E-testit testaussuunnitelman mukaan", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("/");
  });

  it("luo tehtävän, päivittää sen tiedot ja säilyttää ne sivun latauksen jälkeen", () => {
    cy.get("#empty-state").should("be.visible");

    cy.get("#topic").type("Ensimmäinen tehtävä");
    cy.get("#description").type("Alkuperäinen kuvaus");
    cy.get("#priority").select("high");
    cy.get("#status").select("todo");
    cy.get("#save-btn").click();

    cy.get("#task-list .task")
      .should("have.length", 1)
      .and("contain.text", "Ensimmäinen tehtävä")
      .and("contain.text", "Alkuperäinen kuvaus")
      .and("contain.text", "High")
      .and("contain.text", "To do");

    cy.get('#task-list .task button[data-action="edit"]').click();
    cy.get("#topic").clear().type("Muokattu tehtävä");
    cy.get("#description").clear().type("Päivitetty kuvaus");
    cy.get("#status").select("in-progress");
    cy.get("#save-btn").click();

    cy.reload();

    cy.get("#task-list .task")
      .should("have.length", 1)
      .and("contain.text", "Muokattu tehtävä")
      .and("contain.text", "Päivitetty kuvaus")
      .and("contain.text", "In progress");
  });

  it("estää tyhjän otsikon tallennuksen lomakkeella", () => {
    cy.get("#description").type("Kuvaus ilman otsikkoa");
    cy.get("#save-btn").click();

    cy.get("#task-list .task").should("have.length", 0);
    cy.get("#empty-state").should("be.visible");
  });

  it("merkitsee tehtävän valmiiksi (Complete) ja poistaa sen varmistuksen jälkeen", () => {
    cy.get("#topic").type("Poistettava tehtävä");
    cy.get("#save-btn").click();

    cy.get('#task-list .task button[data-action="complete"]').click();
    cy.get("#task-list .task")
      .should("have.class", "done")
      .and("contain.text", "Done");

    cy.on("window:confirm", () => true);
    cy.get('#task-list .task button[data-action="delete"]').click();

    cy.get("#task-list .task").should("have.length", 0);
    cy.get("#empty-state").should("be.visible");
  });

  it("estää XSS-suorituksen syötteissä", () => {
    const payload = `<img src=x onerror="window.__xssRun = true">`;

    cy.get("#topic").type(payload);
    cy.get("#description").type(payload);
    cy.get("#save-btn").click();

    cy.window().its("__xssRun").should("be.undefined");
    cy.get("#task-list .task").should("contain.text", payload);
  });
});
