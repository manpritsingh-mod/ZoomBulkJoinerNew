const { chromium } = require('playwright');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

class ZoomBotJoiner {
    constructor() {
        this.browsers = [];
        this.contexts = [];
        this.pages = [];
        this.screenshotDir = './screenshots';
        this.logFile = './bot-logs.txt';

        // Create screenshots directory
        if (!fs.existsSync(this.screenshotDir)) {
            fs.mkdirSync(this.screenshotDir);
        }
    }

    log(message) {
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] ${message}`;
        console.log(logMessage);
        fs.appendFileSync(this.logFile, logMessage + '\n');
    }

    async takeScreenshot(page, botNumber, reason = 'error') {
        try {
            const filename = `bot-${botNumber}-${reason}-${Date.now()}.png`;
            const filepath = path.join(this.screenshotDir, filename);
            await page.screenshot({ path: filepath, fullPage: true });
            this.log(`Screenshot saved: ${filepath}`);
            return filepath;
        } catch (error) {
            this.log(`Failed to take screenshot for bot ${botNumber}: ${error.message}`);
        }
    }

    async createBot(botNumber, zoomUrl, duration) {
        let browser, context, page;

        try {
            this.log(`Starting bot ${botNumber}...`);

            // Launch browser with optimized settings for speed
            browser = await chromium.launch({
                headless: botNumber > 1, // Show only first bot for verification
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--disable-gpu',
                    '--window-size=800,600',
                    '--disable-extensions',
                    '--disable-plugins',
                    '--disable-images',
                    '--mute-audio',
                    '--disable-background-timer-throttling',
                    '--disable-backgrounding-occluded-windows',
                    '--disable-renderer-backgrounding'
                ]
            });

            context = await browser.newContext({
                viewport: { width: 800, height: 600 },
                permissions: ['camera', 'microphone'],
                userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            });

            page = await context.newPage();

            // Store references
            this.browsers.push(browser);
            this.contexts.push(context);
            this.pages.push(page);

            // Set timeouts
            page.setDefaultTimeout(30000);
            page.setDefaultNavigationTimeout(30000);

            this.log(`Bot ${botNumber}: Navigating to Zoom meeting...`);
            await page.goto(zoomUrl, { waitUntil: 'domcontentloaded' });

            // Handle various Zoom entry scenarios
            await this.handleZoomEntry(page, botNumber);

            // Set duration timer
            if (duration > 0) {
                setTimeout(async () => {
                    await this.closeBotSafely(botNumber, browser, context, page);
                }, duration * 60 * 1000);
            }

            this.log(`Bot ${botNumber}: Successfully joined meeting!`);
            return true;

        } catch (error) {
            this.log(`Bot ${botNumber} failed: ${error.message}`);
            if (page) {
                await this.takeScreenshot(page, botNumber, 'error');
            }
            await this.closeBotSafely(botNumber, browser, context, page);
            return false;
        }
    }

    async handleZoomEntry(page, botNumber) {
        try {
            // Wait for page to load
            await page.waitForTimeout(2000);

            // Try different entry methods
            const selectors = [
                'a[href*="zoomwebkit"]', // Web client link
                'button:has-text("Join from Your Browser")',
                'a:has-text("Join from Your Browser")',
                '#webclient',
                '.webclient'
            ];

            let joined = false;
            for (const selector of selectors) {
                try {
                    const element = await page.waitForSelector(selector, { timeout: 5000 });
                    if (element) {
                        await element.click();
                        this.log(`Bot ${botNumber}: Clicked join from browser`);
                        joined = true;
                        break;
                    }
                } catch (e) {
                    continue;
                }
            }

            if (!joined) {
                // If no join button found, try direct web client URL
                const currentUrl = page.url();
                if (currentUrl.includes('zoom.us/j/')) {
                    const webClientUrl = currentUrl.replace('/j/', '/wc/join/');
                    await page.goto(webClientUrl);
                    this.log(`Bot ${botNumber}: Redirected to web client`);
                }
            }

            await page.waitForTimeout(3000);

            // Handle name input
            await this.handleNameInput(page, botNumber);

            // Handle audio/video settings
            await this.handleMediaSettings(page, botNumber);

            // Join the meeting
            await this.joinMeeting(page, botNumber);

            // Immediate audio muting after join
            await this.immediateAudioMute(page, botNumber);

            // Handle post-join actions
            await this.handlePostJoin(page, botNumber);

        } catch (error) {
            this.log(`Bot ${botNumber}: Error in handleZoomEntry: ${error.message}`);
            await this.takeScreenshot(page, botNumber, 'entry-error');
            throw error;
        }
    }

    async handleNameInput(page, botNumber) {
        // North Indian boys names
        const northIndianNames = [
            'Arjun Singh', 'Aarav Kumar', 'Raj Gupta', 'Aditya Verma', 'Vihaan Deep Singh',
            'Aryan Mohan Agarwal', 'Sai Chandra Reddy', 'Reyansh Kumar Jain', 'Ayaan Shah', 'Krishna Murari Tiwari',
            'Ishaan Malhotra', 'Shaurya Veer Singh', 'Atharv Ranjan Mishra', 'Advait Kumar Saxena', 'Rudra Pratap Singh',
            'Priyanshu Raj Chopra', 'Rohan Kapoor', 'Ranbir Singh Rathore', 'Kabir Das', 'Yuvraj Singh Chauhan',
            'Shivansh Kumar Pandey', 'Arnav Chandra Shukla', 'Harsh Vardhan Singh', 'Dhruv Kumar Ahluwalia', 'Kartik Raj Bansal',
            'Rishav Sinha', 'Darshan Gill', 'Krishna Kant Sharma', 'Moksha Tripathi', 'Virat Bedi',
            'Aayush Goyal', 'Shlok Nath Joshi', 'Raghav Singh Thakur', 'Aarush Dev Khanna', 'Tanish Kumar',
            'Yashvardhan Singh Rajput', 'Mihir Nair', 'Kunal Kumar Oberoi', 'Pranav Singh Sodhi', 'Samarth Raj Sood',
            'Vedant Kumar', 'Anshuman Kumar Yadav', 'Parth Singh Kohli', 'Amardeep Singh Bhatia', 'Nikhil Kumar Sethi',
            'Rohit Singh Mehra', 'Varun Kumar Jindal', 'Akash Deep Singhal', 'Deepak Kumar Kashyap', 'Gaurav Singh Bisht',
            'Manish Rastogi', 'Pradeep Negi', 'Rajesh Tyagi', 'Suresh Dubey', 'Vikash Pathak',
            'Ashish Kumar', 'Naveen Kumar Srivastava', 'Ravi Shankar', 'Sandeep Kumar Mathur', 'Ajay Singh',
            'Vijay Awasthi', 'Sanjay Kumar Chaturvedi', 'Manoj Kumar', 'Anil Kumar Saxena', 'Sunil Kumar',
            'Rakesh Mittal', 'Mahesh Kumar Agrawal', 'Ramesh Chandra Gupta', 'Dinesh Kumar Tomar', 'Mukesh Kumar',
            'Naresh Bhalla', 'Yogesh Kumar Tandon', 'Umesh Kumar Varma', 'Lokesh Singh', 'Hitesh Kumar',
            'Ritesh Jain', 'Jitesh Kumar Puri', 'Kailash Nath Shastri', 'Prakash Kumar Dixit', 'Subhash Chandra Bose',
            'Avinash Ranjan', 'Akshay Kumar', 'Abhishek Tomar', 'Ankit Kumar Bajaj', 'Amit Kumar Sachdeva',
            'Sumit Kumar Goel', 'Mohit Singh Chauhan', 'Lalit Agarwal', 'Hemant Kumar Sharma', 'Shivam Kumar Gupta',
            'Rishabh Rathore', 'Kiran Kumar', 'Lakshmikant Singh'
        ];

        const nameSelectors = [
            'input[placeholder*="name" i]',
            'input[aria-label*="name" i]',
            'input#inputname',
            'input[name="name"]',
            'input[type="text"]'
        ];

        for (const selector of nameSelectors) {
            try {
                const nameInput = await page.waitForSelector(selector, { timeout: 3000 });
                if (nameInput) {
                    const randomName = northIndianNames[Math.floor(Math.random() * northIndianNames.length)];
                    // const nameWithSuffix = `${randomName}_${Math.floor(Math.random() * 999)}`;
                    // await nameInput.fill(nameWithSuffix);
                    // this.log(`Bot ${botNumber}: Name entered as ${nameWithSuffix}`);
                    await nameInput.fill(randomName);
                    this.log(`Bot ${botNumber}: Name entered as ${randomName}`);
                    break;
                }
            } catch (e) {
                continue;
            }
        }
    }

    async handleMediaSettings(page, botNumber) {
        try {
            // Wait a bit for elements to load
            await page.waitForTimeout(2000);

            // More aggressive video disabling
            const videoSelectors = [
                'button[aria-label*="video" i]',
                'button[aria-label*="camera" i]',
                'button:has-text("Turn off video")',
                'button[data-tooltip*="video" i]',
                'button[data-tooltip*="camera" i]',
                '.video-button',
                '[data-testid*="video"]',
                'button[title*="video" i]',
                'button[title*="camera" i]'
            ];

            let videoDisabled = false;
            for (const selector of videoSelectors) {
                try {
                    const videoButtons = await page.$$(selector);
                    for (const videoBtn of videoButtons) {
                        const ariaLabel = await videoBtn.getAttribute('aria-label') || '';
                        const title = await videoBtn.getAttribute('title') || '';

                        if (ariaLabel.toLowerCase().includes('video') || title.toLowerCase().includes('video') ||
                            ariaLabel.toLowerCase().includes('camera') || title.toLowerCase().includes('camera')) {
                            await videoBtn.click();
                            await page.waitForTimeout(500);
                            this.log(`Bot ${botNumber}: Video disabled via ${selector}`);
                            videoDisabled = true;
                        }
                    }
                    if (videoDisabled) break;
                } catch (e) {
                    continue;
                }
            }

            // More aggressive audio muting with multiple attempts
            const audioSelectors = [
                'button[aria-label*="mute" i]',
                'button[aria-label*="audio" i]',
                'button[aria-label*="microphone" i]',
                'button:has-text("Mute")',
                'button:has-text("Join Audio")',
                'button[data-tooltip*="audio" i]',
                'button[data-tooltip*="mute" i]',
                'button[data-tooltip*="microphone" i]',
                '.audio-button',
                '[data-testid*="audio"]',
                '[data-testid*="mute"]',
                'button[title*="mute" i]',
                'button[title*="audio" i]',
                'button[title*="microphone" i]'
            ];

            let audioMuted = false;
            for (const selector of audioSelectors) {
                try {
                    const audioButtons = await page.$$(selector);
                    for (const audioBtn of audioButtons) {
                        const ariaLabel = await audioBtn.getAttribute('aria-label') || '';
                        const title = await audioBtn.getAttribute('title') || '';
                        const textContent = await audioBtn.textContent() || '';

                        // Click if it's an audio/mute related button
                        if (ariaLabel.toLowerCase().includes('mute') ||
                            ariaLabel.toLowerCase().includes('audio') ||
                            ariaLabel.toLowerCase().includes('microphone') ||
                            title.toLowerCase().includes('mute') ||
                            title.toLowerCase().includes('audio') ||
                            title.toLowerCase().includes('microphone') ||
                            textContent.toLowerCase().includes('mute') ||
                            textContent.toLowerCase().includes('audio')) {

                            await audioBtn.click();
                            await page.waitForTimeout(500);
                            this.log(`Bot ${botNumber}: Audio muted via ${selector}`);
                            audioMuted = true;
                        }
                    }
                    if (audioMuted) break;
                } catch (e) {
                    continue;
                }
            }

            // Additional fallback - try keyboard shortcuts
            if (!audioMuted) {
                await page.keyboard.press('Alt+A'); // Zoom shortcut for mute
                await page.waitForTimeout(500);
                this.log(`Bot ${botNumber}: Attempted audio mute via keyboard shortcut`);
            }

            if (!videoDisabled) {
                await page.keyboard.press('Alt+V'); // Zoom shortcut for video
                await page.waitForTimeout(500);
                this.log(`Bot ${botNumber}: Attempted video disable via keyboard shortcut`);
            }

        } catch (error) {
            this.log(`Bot ${botNumber}: Error handling media settings: ${error.message}`);
        }
    }

    async joinMeeting(page, botNumber) {
        const joinSelectors = [
            'button:has-text("Join")',
            'button[aria-label*="join" i]',
            'input[type="submit"][value*="join" i]',
            'button.join-btn',
            '#joinBtn',
            'button:has-text("Join Meeting")',
            'button:has-text("Join Audio Conference")'
        ];

        let joined = false;
        for (const selector of joinSelectors) {
            try {
                const joinBtn = await page.waitForSelector(selector, { timeout: 5000 });
                if (joinBtn) {
                    await joinBtn.click();
                    this.log(`Bot ${botNumber}: Join button clicked`);
                    joined = true;
                    break;
                }
            } catch (e) {
                continue;
            }
        }

        if (!joined) {
            // Try pressing Enter as fallback
            await page.keyboard.press('Enter');
            this.log(`Bot ${botNumber}: Pressed Enter to join`);
        }

        await page.waitForTimeout(5000);
    }

    async immediateAudioMute(page, botNumber) {
        try {
            this.log(`Bot ${botNumber}: Immediate audio muting...`);

            // Wait for meeting interface to load
            await page.waitForTimeout(3000);

            // Try multiple mute strategies immediately
            const muteStrategies = [
                // Strategy 1: Keyboard shortcut
                async () => {
                    await page.keyboard.press('Alt+A');
                    await page.waitForTimeout(500);
                },
                // Strategy 2: Click any mute button
                async () => {
                    const muteButtons = await page.$$('button');
                    for (const btn of muteButtons) {
                        const ariaLabel = await btn.getAttribute('aria-label') || '';
                        const title = await btn.getAttribute('title') || '';
                        if (ariaLabel.toLowerCase().includes('mute') || title.toLowerCase().includes('mute')) {
                            await btn.click();
                            await page.waitForTimeout(500);
                            break;
                        }
                    }
                },
                // Strategy 3: Look for microphone icons
                async () => {
                    const micSelectors = [
                        '[data-testid*="microphone"]',
                        '[aria-label*="microphone"]',
                        'button[title*="microphone"]'
                    ];

                    for (const selector of micSelectors) {
                        try {
                            const micBtn = await page.$(selector);
                            if (micBtn) {
                                await micBtn.click();
                                await page.waitForTimeout(500);
                                break;
                            }
                        } catch (e) {
                            continue;
                        }
                    }
                }
            ];

            // Execute all strategies
            for (const strategy of muteStrategies) {
                try {
                    await strategy();
                } catch (e) {
                    continue;
                }
            }

            this.log(`Bot ${botNumber}: Immediate muting strategies applied`);

        } catch (error) {
            this.log(`Bot ${botNumber}: Error in immediate audio mute: ${error.message}`);
        }
    }

    async handlePostJoin(page, botNumber) {
        try {
            // Handle any popups or dialogs
            const popupSelectors = [
                'button:has-text("Later")',
                'button:has-text("Cancel")',
                'button:has-text("Not now")',
                'button:has-text("Skip")',
                'button[aria-label*="close" i]',
                '.close-button',
                '[data-testid="close-button"]'
            ];

            for (const selector of popupSelectors) {
                try {
                    const popup = await page.$(selector);
                    if (popup) {
                        await popup.click();
                        this.log(`Bot ${botNumber}: Closed popup`);
                        await page.waitForTimeout(1000);
                    }
                } catch (e) {
                    continue;
                }
            }

            // Ensure audio/video are off in the meeting
            await this.ensureMediaOff(page, botNumber);

        } catch (error) {
            this.log(`Bot ${botNumber}: Error in post-join handling: ${error.message}`);
        }
    }

    async ensureMediaOff(page, botNumber) {
        try {
            await page.waitForTimeout(3000); // Wait for meeting to fully load

            // Multiple attempts to ensure audio is muted
            for (let attempt = 0; attempt < 3; attempt++) {
                try {
                    // Look for unmuted microphone buttons (active state)
                    const micButtons = await page.$$('button[aria-label*="mute" i], button[aria-label*="audio" i], button[aria-label*="microphone" i]');

                    for (const btn of micButtons) {
                        const ariaLabel = await btn.getAttribute('aria-label') || '';
                        const ariaPressed = await btn.getAttribute('aria-pressed');
                        const classList = await btn.getAttribute('class') || '';

                        // If button indicates microphone is ON, click to mute
                        if (ariaLabel.toLowerCase().includes('mute') &&
                            (ariaPressed === 'false' || classList.includes('active') || classList.includes('on'))) {
                            await btn.click();
                            await page.waitForTimeout(1000);
                            this.log(`Bot ${botNumber}: Muted microphone (attempt ${attempt + 1})`);
                        }
                    }

                    // Also try finding buttons by their visual state
                    const allButtons = await page.$$('button');
                    for (const btn of allButtons) {
                        const ariaLabel = await btn.getAttribute('aria-label') || '';
                        const title = await btn.getAttribute('title') || '';

                        if ((ariaLabel.toLowerCase().includes('unmute') || title.toLowerCase().includes('unmute')) ||
                            (ariaLabel.toLowerCase().includes('turn on microphone') || title.toLowerCase().includes('turn on microphone'))) {
                            // This means audio is currently muted, which is what we want
                            this.log(`Bot ${botNumber}: Audio already muted`);
                            break;
                        } else if ((ariaLabel.toLowerCase().includes('mute') && !ariaLabel.toLowerCase().includes('unmute')) ||
                            (title.toLowerCase().includes('mute') && !title.toLowerCase().includes('unmute'))) {
                            // This means we need to mute
                            await btn.click();
                            await page.waitForTimeout(1000);
                            this.log(`Bot ${botNumber}: Clicked mute button (attempt ${attempt + 1})`);
                        }
                    }

                } catch (e) {
                    this.log(`Bot ${botNumber}: Attempt ${attempt + 1} to mute failed: ${e.message}`);
                }

                await page.waitForTimeout(1000);
            }

            // Ensure video is off with multiple attempts
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    const videoButtons = await page.$$('button[aria-label*="video" i], button[aria-label*="camera" i]');

                    for (const btn of videoButtons) {
                        const ariaLabel = await btn.getAttribute('aria-label') || '';
                        const ariaPressed = await btn.getAttribute('aria-pressed');

                        if (ariaLabel.toLowerCase().includes('video') && ariaPressed === 'true') {
                            await btn.click();
                            await page.waitForTimeout(500);
                            this.log(`Bot ${botNumber}: Ensured video is off (attempt ${attempt + 1})`);
                        }
                    }
                } catch (e) {
                    this.log(`Bot ${botNumber}: Video disable attempt ${attempt + 1} failed: ${e.message}`);
                }
            }

            // Final keyboard shortcut attempts
            await page.keyboard.press('Alt+A'); // Mute shortcut
            await page.waitForTimeout(500);
            await page.keyboard.press('Alt+V'); // Video off shortcut

            this.log(`Bot ${botNumber}: Final media settings applied`);

        } catch (error) {
            this.log(`Bot ${botNumber}: Error ensuring media is off: ${error.message}`);
        }
    }

    async closeBotSafely(botNumber, browser, context, page) {
        try {
            this.log(`Bot ${botNumber}: Closing...`);
            if (page) await page.close();
            if (context) await context.close();
            if (browser) await browser.close();
            this.log(`Bot ${botNumber}: Closed successfully`);
        } catch (error) {
            this.log(`Bot ${botNumber}: Error closing: ${error.message}`);
        }
    }

    async startBots(zoomUrl, numberOfBots, duration) {
        this.log(`Starting ${numberOfBots} bots for ${duration} minutes...`);
        this.log(`Zoom URL: ${zoomUrl}`);

        const promises = [];
        const batchSize = 10; // Increased batch size for 100 bots

        for (let i = 0; i < numberOfBots; i += batchSize) {
            const batch = [];
            const batchEnd = Math.min(i + batchSize, numberOfBots);

            for (let j = i; j < batchEnd; j++) {
                batch.push(this.createBot(j + 1, zoomUrl, duration));
            }

            // Wait for current batch to complete before starting next
            const results = await Promise.allSettled(batch);
            const successful = results.filter(r => r.status === 'fulfilled' && r.value).length;
            this.log(`Batch ${Math.floor(i / batchSize) + 1}: ${successful}/${batch.length} bots joined successfully`);

            // Smaller delay between batches for faster processing
            if (i + batchSize < numberOfBots) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        this.log('All bots processing completed!');
    }

    async cleanup() {
        this.log('Cleaning up all bots...');

        for (let i = 0; i < this.browsers.length; i++) {
            await this.closeBotSafely(i + 1, this.browsers[i], this.contexts[i], this.pages[i]);
        }

        this.browsers = [];
        this.contexts = [];
        this.pages = [];

        this.log('Cleanup completed');
    }
}

// CLI Interface
async function main() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    const question = (prompt) => new Promise(resolve => rl.question(prompt, resolve));

    try {
        console.log('=== Zoom Bot Joiner ===\n');

        const zoomUrl = await question('Enter Zoom meeting URL: ');
        const numberOfBots = parseInt(await question('Enter number of bots (default 100): ') || '100');
        const duration = parseInt(await question('Enter duration in minutes (0 for unlimited): ') || '0');

        if (!zoomUrl.includes('zoom.us')) {
            console.log('Invalid Zoom URL provided');
            process.exit(1);
        }

        const botJoiner = new ZoomBotJoiner();

        // Handle cleanup on exit
        process.on('SIGINT', async () => {
            console.log('\nReceived SIGINT, cleaning up...');
            await botJoiner.cleanup();
            process.exit(0);
        });

        await botJoiner.startBots(zoomUrl, numberOfBots, duration);

        if (duration === 0) {
            console.log('\nBots are running indefinitely. Press Ctrl+C to stop all bots.');
            // Keep the process alive
            await new Promise(() => { });
        }

    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        rl.close();
    }
}

if (require.main === module) {
    main();
}

module.exports = ZoomBotJoiner;