import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

class CustomReporter implements Reporter {
  private tests: TestCase[] = [];

  onBegin(_config: FullConfig, suite: Suite): void {
    this.tests = suite.allTests();
    console.log(`\n[CustomReporter] Starting run with ${this.tests.length} test(s).\n`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const status =
      result.status === 'failed' && test.expectedStatus === 'failed'
        ? 'EXPECTED_FAILURE'
        : result.status.toUpperCase();

    console.log(
      `[CustomReporter] ${status} ${test.titlePath().join(' > ')} (${result.duration}ms)`,
    );

    if (result.error?.message) {
      console.error(result.error.message);
    }
  }

  onEnd(result: FullResult): void {
    const outcomes = this.tests.map((test) => test.outcome());
    const passed = outcomes.filter((outcome) => outcome === 'expected').length;
    const flaky = outcomes.filter((outcome) => outcome === 'flaky').length;
    const failed = outcomes.filter((outcome) => outcome === 'unexpected').length;
    const skipped = outcomes.filter((outcome) => outcome === 'skipped').length;

    console.log(
      `\n[CustomReporter] Run ${result.status}: ${passed} passed, ${flaky} flaky, ${failed} failed, ${skipped} skipped.\n`,
    );
  }
}

export default CustomReporter;
