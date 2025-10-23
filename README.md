# Zoom Bot Joiner

Automated tool to join multiple bots to Zoom meetings using Playwright.

## Features

- Join up to 30+ bots simultaneously
- Fast headless operation (only first bot shows for verification)
- Automatic audio/video muting
- Error handling with screenshots
- Batch processing to avoid overwhelming the system
- Configurable duration
- Comprehensive logging

## Installation

1. Install dependencies:
```bash
npm install
```

2. Install Playwright browsers:
```bash
npm run install-browsers
```

## Usage

Run the bot joiner:
```bash
npm start
```

You'll be prompted for:
- Zoom meeting URL
- Number of bots (default: 30)
- Duration in minutes (0 for unlimited)

## Features

### Speed Optimizations
- Headless browsers (except first one for verification)
- Disabled images, extensions, and unnecessary features
- Batch processing (5 bots at a time)
- Optimized browser arguments

### Error Handling
- Screenshots saved to `./screenshots/` folder
- Detailed logging in `bot-logs.txt`
- Automatic retry mechanisms
- Safe cleanup on exit

### Bot Behavior
- Random names (Bot_1_xxxxx format)
- Audio and video automatically disabled
- Handles various Zoom entry scenarios
- Dismisses popups automatically

## File Structure

```
zoom-bot-joiner/
├── package.json
├── zoom-bot.js          # Main bot logic
├── README.md
├── screenshots/         # Error screenshots
└── bot-logs.txt        # Detailed logs
```

## Troubleshooting

1. **Bots not joining**: Check the logs in `bot-logs.txt`
2. **Screenshots**: Error screenshots are saved in `./screenshots/`
3. **Performance**: Reduce batch size if system is overwhelmed
4. **Zoom blocks**: Use different IP or reduce bot count

## Notes

- First bot runs with GUI for verification
- Remaining bots run headless for speed
- Press Ctrl+C to stop all bots
- Logs show detailed progress for each bot