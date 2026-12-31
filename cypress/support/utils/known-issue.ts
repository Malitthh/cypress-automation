interface KnownIssue {
  /** The number in docs/TEST-STRATEGY.md. */
  id: string;
  /** What SHOULD happen. */
  title: string;
  /** The failure we expect today. Any other failure is a new problem and stays red. */
  failsWith: RegExp;
}

// The fault is there every time, so waiting the full time for it to go away would only slow the run down.
const SHORT_WAIT_MS = 4_000;

/**
 * A test for a fault that the site still has. It asserts the right behaviour and passes while the fault exists.
 * It turns red when the fault is fixed, so nobody forgets to turn it into a normal test.
 */
export function knownIssue({ id, title, failsWith }: KnownIssue, body: () => void): void {
  it(`${title} (known issue ${id})`, { retries: 0, defaultCommandTimeout: SHORT_WAIT_MS }, () => {
    let isFixed = false;
    cy.on('fail', (error) => {
      if (!isFixed && failsWith.test(error.message)) return false;
      throw error;
    });

    body();

    cy.wrap(null, { log: false }).then(() => {
      isFixed = true;
      throw new Error(`${id} is fixed. Replace knownIssue() by it() and remove ${id} from docs/TEST-STRATEGY.md.`);
    });
  });
}
