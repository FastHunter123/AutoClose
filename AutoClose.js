const express = require("express");
const puppeteer = require("puppeteer");

const app = express();
app.use(express.json());

app.post("/submit", async (req, res) => {
    const browser = await puppeteer.launch({ headless: false });
    const page = await browser.newPage();
    const amount_ = req.body.amount;

    let paymentUrl = null;

    // перехватываем API запрос create-razorpay-order
    page.on("response", async (response) => {
        const url = response.url();

        if (url.includes("create-razorpay-order")) {
            try {
                const data = await response.json();
                if (data?.data?.short_url) {
                    paymentUrl = data.data.short_url;
                    console.log("🔥 Razorpay link:", paymentUrl);
                }
            } catch (e) {
                console.log("Ошибка парсинга Razorpay:", e);
            }
        }
    });

    await page.goto("https://tapnotech.in/payment/Search%20Engine%20Optimization");

    await page.type("#amount", amount_);
    await page.type("#lastName", "AUTOFILL2024");

    await page.waitForResponse(r =>
        r.url().includes("verify-autofill-code") &&
        r.status() === 200
    );

    await page.evaluate(() => document.querySelector("#amount").value = "");
    await page.type("#amount", amount_);

    await page.waitForSelector("button.w-full.bg-blue-600");

    const payBtn = await page.$("button.w-full.bg-blue-600");
    await payBtn.click();

    // ждём пока запрос поймается
    await new Promise(resolve => setTimeout(resolve, 4000));

    await browser.close();

    res.json({
        status: paymentUrl ? "success" : "failed",
        paymentUrl
    });
});

app.listen(3000, () => console.log("Server running"));
