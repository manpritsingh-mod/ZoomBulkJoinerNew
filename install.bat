@echo off
echo Installing Zoom Bot Joiner...
echo.

echo Installing Node.js dependencies...
npm install

echo.
echo Installing Playwright browsers...
npx playwright install

echo.
echo Installation complete!
echo.
echo To run the bot joiner, use: npm start
echo.
pause