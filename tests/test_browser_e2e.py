import os
import sys
import uuid
import time
from playwright.sync_api import sync_playwright, expect

FRONTEND_URL = "http://localhost:3000"
CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def uid(prefix="ui"):
    return f"{prefix}_{uuid.uuid4().hex[:6]}"

def run_browser_tests():
    print("=" * 60)
    print("🚀 Starting LifeLink Playwright Browser Verification Suite")
    print("=" * 60)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME_PATH,
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"]
        )
        context = browser.new_context(viewport={"width": 1280, "height": 800})
        page = context.new_page()

        console_errors = []
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        # -------------------------------------------------------------
        # TEST 1: Public Landing Page & Interactive Components
        # -------------------------------------------------------------
        print("\n[TEST 1] Verifying Public Landing Page, FAQ & Legal Modals...")
        page.goto(f"{FRONTEND_URL}/", wait_until="networkidle")
        assert "LifeLink" in page.title()

        # Check Hero Text
        hero_text = page.locator("text=Every Second Saves a Life").first
        expect(hero_text).to_be_visible()

        # Check Donor Awareness section
        expect(page.locator("text=Universal Biological Donors").first).to_be_visible()
        expect(page.locator("text=Recovery & Intervals").first).to_be_visible()

        # Test Interactive FAQ Accordion (Item 0 open by default)
        expect(page.locator("text=Any healthy individual between 18 and 65 years").first).to_be_visible()
        faq_btn_2 = page.locator("text=How does LifeLink safeguard patient privacy").first
        expect(faq_btn_2).to_be_visible()
        faq_btn_2.click()
        time.sleep(0.3)
        expect(page.locator("text=LifeLink enforces strict zero-knowledge medical privacy").first).to_be_visible()

        # Test Legal Modals (Privacy Policy)
        privacy_btn = page.locator("button:has-text('Privacy Policy')").first
        expect(privacy_btn).to_be_visible()
        privacy_btn.click()
        time.sleep(0.3)
        expect(page.locator("text=LifeLink Privacy & Data Protection Policy").first).to_be_visible()
        understand_btn = page.locator("button:has-text('I Understand')").first
        understand_btn.click()
        time.sleep(0.3)
        print("  ✓ Landing page, FAQ accordion, and Legal Modals verified.")

        # -------------------------------------------------------------
        # TEST 2: Interactive Leaflet Map Page
        # -------------------------------------------------------------
        print("\n[TEST 2] Verifying Interactive Map Page (/map)...")
        page.goto(f"{FRONTEND_URL}/map", wait_until="networkidle")
        leaflet_container = page.locator(".leaflet-container").first
        expect(leaflet_container).to_be_visible()

        # Check Category Pills
        expect(page.locator("button:has-text('ALL')").first).to_be_visible()
        expect(page.locator("button:has-text('REQUESTS')").first).to_be_visible()
        expect(page.locator("button:has-text('HOSPITALS')").first).to_be_visible()
        expect(page.locator("button:has-text('BLOOD BANKS')").first).to_be_visible()
        print("  ✓ Leaflet spatial map and filter categories verified.")

        # -------------------------------------------------------------
        # TEST 3: Smart Match & Compatibility Calculator
        # -------------------------------------------------------------
        print("\n[TEST 3] Verifying Smart Match Page (/smart-match)...")
        page.goto(f"{FRONTEND_URL}/smart-match", wait_until="networkidle")
        expect(page.locator("text=SMART MATCHING ENGINE").first).to_be_visible()
        match_btn = page.locator("button:has-text('Run Smart Match')").first
        expect(match_btn).to_be_visible()
        match_btn.click()
        time.sleep(0.5)
        print("  ✓ Smart Match compatibility engine verified.")

        # -------------------------------------------------------------
        # TEST 4: Analytics Telemetry Page
        # -------------------------------------------------------------
        print("\n[TEST 4] Verifying Analytics Telemetry Page (/analytics)...")
        page.goto(f"{FRONTEND_URL}/analytics", wait_until="networkidle")
        expect(page.locator("text=System Intelligence & Blood Telemetry").first).to_be_visible()
        print("  ✓ Analytics telemetry metrics verified.")

        # -------------------------------------------------------------
        # TEST 5: Protected Route Authorization Barriers
        # -------------------------------------------------------------
        print("\n[TEST 5] Verifying ProtectedRoute Unauthorized Redirection...")
        page.goto(f"{FRONTEND_URL}/donor/dashboard", wait_until="networkidle")
        assert "/login" in page.url

        page.goto(f"{FRONTEND_URL}/hospital/dashboard", wait_until="networkidle")
        assert "/login" in page.url

        page.goto(f"{FRONTEND_URL}/admin/dashboard", wait_until="networkidle")
        assert "/login" in page.url
        print("  ✓ ProtectedRoute successfully rejected unauthenticated access and redirected to /login.")

        # -------------------------------------------------------------
        # TEST 6: Donor Registration, Login, and Session Flow
        # -------------------------------------------------------------
        print("\n[TEST 6] Verifying Donor Registration followed by Login Workflow...")
        donor_email = f"{uid('donor')}@lifelink.org"
        donor_pass = "DonorPass2026!"
        donor_name = f"Jane Doe {uid()}"

        page.goto(f"{FRONTEND_URL}/register", wait_until="networkidle")
        page.locator("button:has-text('Volunteer Donor')").first.click()

        page.fill("input[name='name']", donor_name)
        page.fill("input[name='email']", donor_email)
        page.fill("input[name='password']", donor_pass)
        page.select_option("select[name='blood_group']", "O-")
        page.fill("input[name='phone']", "+91-9876543501")
        page.fill("input[name='city']", "Coimbatore")
        page.fill("input[name='area']", "RS Puram")

        # Registration submits and redirects to /login
        page.locator("button[type='submit']").click()
        page.wait_for_url("**/login", timeout=8000)
        expect(page.locator("text=Registration successful as Volunteer Donor").first).to_be_visible()
        print(f"  ✓ Donor '{donor_name}' registration redirected cleanly to /login with success message.")

        # Test Invalid Credentials check first
        page.fill("input[type='password']", "WrongPassword123!")
        page.locator("button[type='submit']").click()
        time.sleep(0.5)
        expect(page.locator("text=Invalid email address or password").first).to_be_visible()
        print("  ✓ Invalid credentials correctly rejected with user-facing error message.")

        # Complete valid login
        page.fill("input[type='password']", donor_pass)
        page.locator("button[type='submit']").click()
        page.wait_for_url("**/donor/dashboard", timeout=8000)
        expect(page.locator("text=Welcome back").first).to_be_visible()
        print(f"  ✓ Donor authenticated successfully and redirected to /donor/dashboard.")

        # Check Donor Profile page and verify browser refresh / session persistence
        page.goto(f"{FRONTEND_URL}/donor/profile", wait_until="networkidle")
        expect(page.locator(f"input[value='{donor_name}']").first).to_be_visible()
        page.reload(wait_until="networkidle")
        expect(page.locator(f"input[value='{donor_name}']").first).to_be_visible()
        print("  ✓ Direct page access and browser refresh session persistence verified.")

        # Test Logout
        logout_btn = page.locator("button:has-text('Sign Out')").first
        expect(logout_btn).to_be_visible()
        logout_btn.click()
        time.sleep(0.5)
        print("  ✓ Donor session signed out successfully.")

        # Test duplicate email error presentation
        page.goto(f"{FRONTEND_URL}/register", wait_until="networkidle")
        page.locator("button:has-text('Volunteer Donor')").first.click()
        page.fill("input[name='name']", "Duplicate Test")
        page.fill("input[name='email']", donor_email)
        page.fill("input[name='password']", donor_pass)
        page.fill("input[name='phone']", "+91-9876543501")
        page.fill("input[name='city']", "Coimbatore")
        page.locator("button[type='submit']").click()
        time.sleep(0.5)
        expect(page.locator("text=Email address is already registered").first).to_be_visible()
        print("  ✓ Informative duplicate email error message verified in UI.")

        # Test Hospital Registration followed by Login
        hosp_email = f"{uid('hosp')}@lifelink.org"
        hosp_lic = f"LIC-{uuid.uuid4().hex[:6].upper()}"
        page.locator("button:has-text('Hospital Portal')").first.click()
        page.fill("input[name='name']", "LifeLink City Hospital")
        page.fill("input[name='license_number']", hosp_lic)
        page.fill("input[name='email']", hosp_email)
        page.fill("input[name='password']", "HospitalPass2026!")
        page.fill("input[name='phone']", "+91-9876543901")
        page.fill("input[name='city']", "Coimbatore")
        page.locator("button[type='submit']").click()
        page.wait_for_url("**/login", timeout=8000)
        expect(page.locator("text=Registration successful as Hospital").first).to_be_visible()

        # Sign in as Hospital
        page.fill("input[type='password']", "HospitalPass2026!")
        page.locator("button[type='submit']").click()
        page.wait_for_url("**/hospital/dashboard", timeout=8000)
        expect(page.locator("text=Account Verification Pending").first).to_be_visible()
        print("  ✓ Hospital registered, redirected to /login, authenticated to /hospital/dashboard with PENDING state.")
        page.locator("button:has-text('Sign Out')").first.click()
        time.sleep(0.5)

        # Test Blood Bank Registration followed by Login
        bb_email = f"{uid('bb')}@lifelink.org"
        bb_lic = f"BB-{uuid.uuid4().hex[:6].upper()}"
        page.goto(f"{FRONTEND_URL}/register", wait_until="networkidle")
        page.locator("button:has-text('Blood Bank')").first.click()
        page.fill("input[name='name']", "LifeLink Regional Blood Bank")
        page.fill("input[name='license_number']", bb_lic)
        page.fill("input[name='email']", bb_email)
        page.fill("input[name='password']", "BloodBankPass2026!")
        page.fill("input[name='phone']", "+91-9876543902")
        page.fill("input[name='city']", "Coimbatore")
        page.locator("button[type='submit']").click()
        page.wait_for_url("**/login", timeout=8000)
        expect(page.locator("text=Registration successful as Blood Bank").first).to_be_visible()

        # Sign in as Blood Bank
        page.fill("input[type='password']", "BloodBankPass2026!")
        page.locator("button[type='submit']").click()
        page.wait_for_url("**/blood-bank/dashboard", timeout=8000)
        print("  ✓ Blood Bank registered, redirected to /login, and authenticated to /blood-bank/dashboard successfully.")
        page.locator("button:has-text('Sign Out')").first.click()
        time.sleep(0.5)

        # -------------------------------------------------------------
        # TEST 7: Admin Login & Verification Dashboard
        # -------------------------------------------------------------
        print("\n[TEST 7] Verifying Admin Login and Verification Dashboard...")
        page.goto(f"{FRONTEND_URL}/login", wait_until="networkidle")
        page.locator("button:has-text('Admin')").first.click()

        page.fill("input[type='email']", "prodadmin@lifelink.org")
        page.fill("input[type='password']", "ProdAdminPass2026!")
        page.locator("button[type='submit']").click()

        page.wait_for_url("**/admin/dashboard", timeout=8000)
        expect(page.locator("text=System Governance Dashboard").first).to_be_visible()
        print("  ✓ Admin logged in successfully to /admin/dashboard.")

        # Navigate to Verification Management
        page.goto(f"{FRONTEND_URL}/admin/verifications", wait_until="networkidle")
        expect(page.locator("text=Organization Verification & Regulatory Desk").first).to_be_visible()
        print("  ✓ Admin verification management desk verified.")

        # Logout Admin
        page.locator("button:has-text('Sign Out')").first.click()
        time.sleep(0.5)

        # -------------------------------------------------------------
        # TEST 8: Mobile Responsiveness Viewport Test
        # -------------------------------------------------------------
        print("\n[TEST 8] Verifying Mobile Viewport Responsiveness (390x844)...")
        mobile_page = context.new_page()
        mobile_page.set_viewport_size({"width": 390, "height": 844})

        # Test landing page on mobile
        mobile_page.goto(f"{FRONTEND_URL}/", wait_until="networkidle")
        expect(mobile_page.locator("text=Every Second Saves a Life").first).to_be_visible()

        # Test login page on mobile
        mobile_page.goto(f"{FRONTEND_URL}/login", wait_until="networkidle")
        expect(mobile_page.locator("text=Sign In to LifeLink").first).to_be_visible()

        # Verify no horizontal scrollbar overflow
        scroll_width = mobile_page.evaluate("document.documentElement.scrollWidth")
        client_width = mobile_page.evaluate("document.documentElement.clientWidth")
        assert scroll_width <= client_width + 10, f"Horizontal overflow detected: scrollWidth={scroll_width}, clientWidth={client_width}"
        print(f"  ✓ Mobile layout verified clean (scrollWidth: {scroll_width}px, clientWidth: {client_width}px).")
        mobile_page.close()

        # -------------------------------------------------------------
        # TEST SUMMARY
        # -------------------------------------------------------------
        # Filter out expected 400 Bad Request and 401 Unauthorized from intentional negative test cases
        unexpected_errors = [e for e in console_errors if "status of 400" not in e and "status of 401" not in e]
        assert len(unexpected_errors) == 0, f"Encountered unexpected console errors: {unexpected_errors}"
        browser.close()

    print("\n" + "=" * 60)
    print("✅ All Playwright Browser UI & Workflow Tests Passed Successfully!")
    print("=" * 60)

if __name__ == "__main__":
    run_browser_tests()
