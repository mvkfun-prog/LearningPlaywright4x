import{test,expect} from '@playwright/test';

test("Very Cure Health services login", async ({page}) => {
   await page.goto("https://katalon-demo-cura.herokuapp.com/");
   let appoitnment_button = page.locator("#btn-make-appointment");
   await appoitnment_button.click();
});
