#!/bin/bash

BASE_URL="http://172.18.23.80:9342"
SCREENSHOT_DIR="screenshots"
mkdir -p "$SCREENSHOT_DIR"

# Set up API key header if API_KEY is set
if [ -n "$API_KEY" ]; then
    # Use the first key if multiple are provided
    FIRST_KEY=$(echo "$API_KEY" | cut -d',' -f1)
    AUTH_HEADER="-H \"x-api-key: $FIRST_KEY\""
else
    AUTH_HEADER=""
fi

# Function to cleanup session
cleanup_session() {
    local session_id=$1
    echo -e "\nCleaning up session..."
    curl -s -X DELETE "${BASE_URL}/session/${session_id}" $AUTH_HEADER
    if [ $? -eq 0 ]; then
        echo "Session cleaned up successfully"
    else
        echo "Failed to cleanup session"
    fi
}

# Function to handle script exit
cleanup() {
    if [ -n "$SESSION_ID" ]; then
        cleanup_session "$SESSION_ID"
    fi
    if [ -n "$KEEPALIVE_PID" ]; then
        kill $KEEPALIVE_PID 2>/dev/null
    fi
    exit
}

# Set up trap for script interruption
trap cleanup EXIT INT TERM

echo "Testing Playwright API endpoints..."

# Create a new session
echo -e "\n1. Creating new session..."
SESSION_RESPONSE=$(curl -s -X POST "${BASE_URL}/session/new" $AUTH_HEADER -H "Content-Type: application/json" -d '{"name": "Google Test"}')
SESSION_ID=$(echo "$SESSION_RESPONSE" | sed 's/.*"id":"\([^"]*\)".*/\1/')

if [ -z "$SESSION_ID" ]; then
    echo "Failed to create session. Response: $SESSION_RESPONSE"
    exit 1
fi

echo "Session created with ID: $SESSION_ID"

# Function to keep session alive
keep_alive() {
    while true; do
        echo "Sending keepalive..."
        curl -s -X POST "${BASE_URL}/session/${SESSION_ID}/keepalive" $AUTH_HEADER > /dev/null
        sleep 30  # Send keepalive every 30 seconds
    done
}

# Start keepalive in background
keep_alive &
KEEPALIVE_PID=$!

# Navigate to Google
echo -e "\n2. Navigating to Google..."
RESPONSE=$(curl -s -X POST "${BASE_URL}/session/${SESSION_ID}/goto" \
  $AUTH_HEADER \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.google.com"}')
echo "Navigation response: $RESPONSE"

# Wait for page to load and stabilize
echo "Waiting for page to load..."
sleep 5

# Try multiple selectors to find the search box
echo -e "\n3. Searching for Google search box..."
SEARCH_RESPONSE=$(curl -s -X POST "${BASE_URL}/session/${SESSION_ID}/search" \
  $AUTH_HEADER \
  -H "Content-Type: application/json" \
  -d '{
    "method": "css",
    "selector": "textarea[name=\"q\"], input[name=\"q\"], [aria-label=\"Search\"]",
    "attributes": ["name", "type", "aria-label"],
    "all": true
  }')
echo "Search response: $SEARCH_RESPONSE"

# Type "Playwright" into the search box
echo -e "\n4. Typing 'Playwright' into search box..."
TYPE_RESPONSE=$(curl -s -X POST "${BASE_URL}/session/${SESSION_ID}/type" \
  $AUTH_HEADER \
  -H "Content-Type: application/json" \
  -d '{
    "selector": "textarea[name=\"q\"], input[name=\"q\"], [aria-label=\"Search\"]",
    "text": "Playwright"
  }')
echo "Type response: $TYPE_RESPONSE"

echo "Waiting after typing..."
sleep 2

# Try to click the search button using different selectors
echo -e "\n5. Clicking Google Search button..."
CLICK_RESPONSE=$(curl -s -X POST "${BASE_URL}/session/${SESSION_ID}/click" \
  $AUTH_HEADER \
  -H "Content-Type: application/json" \
  -d '{
    "selector": "[name=\"btnK\"], [aria-label=\"Google Search\"]"
  }')
echo "Click response: $CLICK_RESPONSE"

echo "Waiting for search results..."
sleep 3

# Take a screenshot of the search results
echo -e "\n6. Taking a screenshot of search results..."
SCREENSHOT_PATH="${SCREENSHOT_DIR}/google_search_${SESSION_ID}_$(date +%Y%m%d_%H%M%S).png"
if curl -s "${BASE_URL}/session/${SESSION_ID}/screenshot" $AUTH_HEADER --output "$SCREENSHOT_PATH"; then
    echo "Screenshot saved to: $SCREENSHOT_PATH"
    if [ ! -s "$SCREENSHOT_PATH" ]; then
        echo "Warning: Screenshot file is empty"
    fi
else
    echo "Failed to save screenshot"
fi

echo -e "\n7. Getting page DOM..."
DOM_FILE="google_search_results_${SESSION_ID}.html"
if curl -s "${BASE_URL}/session/${SESSION_ID}/dom" $AUTH_HEADER --output "$DOM_FILE"; then
    echo "DOM saved to: $DOM_FILE"
    if [ ! -s "$DOM_FILE" ]; then
        echo "Warning: DOM file is empty"
    fi
else
    echo "Failed to save DOM"
fi

# Kill the keepalive process
kill $KEEPALIVE_PID

echo -e "\nTest completed!"
echo "Screenshot location: $SCREENSHOT_PATH"
echo "DOM saved to: $DOM_FILE" 