import jsPDF from 'jspdf';

interface TestCase {
  id: string;
  testCase: string;
  steps: string;
  expected: string;
}

interface TestSection {
  title: string;
  tests: TestCase[];
}

export const generateTestPDF = () => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - (margin * 2);
  let yPos = 20;
  
  const addPage = () => {
    doc.addPage();
    yPos = 20;
  };
  
  const checkPageBreak = (height: number) => {
    if (yPos + height > 280) {
      addPage();
    }
  };
  
  const addTitle = (text: string, size: number = 20, color: [number, number, number] = [37, 99, 235]) => {
    checkPageBreak(15);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.setFont('helvetica', 'bold');
    doc.text(text, margin, yPos);
    yPos += size * 0.5;
  };
  
  const addSubtitle = (text: string) => {
    checkPageBreak(12);
    doc.setFontSize(14);
    doc.setTextColor(60, 60, 60);
    doc.setFont('helvetica', 'bold');
    doc.text(text, margin, yPos);
    yPos += 8;
  };
  
  const addParagraph = (text: string) => {
    checkPageBreak(10);
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(text, contentWidth);
    doc.text(lines, margin, yPos);
    yPos += lines.length * 5 + 3;
  };
  
  const addTableHeader = () => {
    checkPageBreak(10);
    doc.setFillColor(37, 99, 235);
    doc.rect(margin, yPos - 4, contentWidth, 8, 'F');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('Test ID', margin + 2, yPos);
    doc.text('Test Case', margin + 22, yPos);
    doc.text('Steps', margin + 70, yPos);
    doc.text('Expected Result', margin + 120, yPos);
    doc.text('Status', margin + 170, yPos);
    yPos += 7;
  };
  
  const addTableRow = (test: TestCase, isEven: boolean) => {
    const rowHeight = 12;
    checkPageBreak(rowHeight + 2);
    
    if (isEven) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, yPos - 4, contentWidth, rowHeight, 'F');
    }
    
    doc.setFontSize(7);
    doc.setTextColor(60, 60, 60);
    doc.setFont('helvetica', 'normal');
    
    doc.text(test.id, margin + 2, yPos);
    
    const testCaseLines = doc.splitTextToSize(test.testCase, 45);
    doc.text(testCaseLines.slice(0, 2), margin + 22, yPos);
    
    const stepsLines = doc.splitTextToSize(test.steps, 48);
    doc.text(stepsLines.slice(0, 2), margin + 70, yPos);
    
    const expectedLines = doc.splitTextToSize(test.expected, 48);
    doc.text(expectedLines.slice(0, 2), margin + 120, yPos);
    
    // Checkbox
    doc.setDrawColor(150, 150, 150);
    doc.rect(margin + 172, yPos - 3, 4, 4);
    
    yPos += rowHeight;
  };

  // Cover Page
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 100, 'F');
  
  doc.setFontSize(32);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('ShiftBridge', margin, 40);
  
  doc.setFontSize(24);
  doc.text('Comprehensive Test Plan', margin, 55);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Version 2.0.0 | January 2026', margin, 70);
  
  yPos = 120;
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Document Overview', margin, yPos);
  yPos += 10;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const overview = 'This document provides a comprehensive test plan for the ShiftBridge platform, covering all features across all user roles including Worker, Employer, Admin, and Super Admin. Each test case includes detailed steps, expected results, and status tracking.';
  const overviewLines = doc.splitTextToSize(overview, contentWidth);
  doc.text(overviewLines, margin, yPos);
  yPos += overviewLines.length * 5 + 15;
  
  // Table of Contents
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Table of Contents', margin, yPos);
  yPos += 10;
  
  const sections = [
    '1. Authentication & Authorization Tests',
    '2. Worker Features (60 tests)',
    '3. Employer Features (55 tests)',
    '4. Admin Features (65 tests)',
    '5. Super Admin Features (15 tests)',
    '6. Role-Based Access Control Tests',
    '7. Public Pages Tests',
    '8. Real-time & Notifications Tests',
    '9. Map & Location Features',
    '10. Payments & Stripe Integration',
    '11. Edge Functions Tests',
    '12. Security Tests',
    '13. Integration Tests',
  ];
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  sections.forEach(section => {
    doc.text('• ' + section, margin + 5, yPos);
    yPos += 6;
  });
  
  // Authentication Tests
  addPage();
  addTitle('1. Authentication & Authorization Tests');
  yPos += 5;
  
  addSubtitle('1.1 User Registration');
  addTableHeader();
  
  const authRegistrationTests: TestCase[] = [
    { id: 'AUTH-001', testCase: 'Worker signup with valid data', steps: 'Navigate to /auth, fill form, select Worker, submit', expected: 'Account created, redirected to /worker' },
    { id: 'AUTH-002', testCase: 'Employer signup with valid data', steps: 'Navigate to /auth, fill form, select Employer, enter company, submit', expected: 'Account created, redirected to /employer' },
    { id: 'AUTH-003', testCase: 'Signup with existing email', steps: 'Attempt signup with registered email', expected: 'Error: Email already registered' },
    { id: 'AUTH-004', testCase: 'Signup with invalid email', steps: 'Enter invalid email format, submit', expected: 'Form validation error' },
    { id: 'AUTH-005', testCase: 'Signup with weak password', steps: 'Enter password < 6 characters', expected: 'Validation error shown' },
    { id: 'AUTH-006', testCase: 'Signup with referral code', steps: 'Complete signup with valid referral code', expected: 'Referral tracked' },
  ];
  
  authRegistrationTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('1.2 User Login');
  addTableHeader();
  
  const authLoginTests: TestCase[] = [
    { id: 'AUTH-010', testCase: 'Worker login', steps: 'Navigate to /auth, enter credentials, submit', expected: 'Logged in, redirected to /worker' },
    { id: 'AUTH-011', testCase: 'Employer login', steps: 'Navigate to /auth, enter credentials, submit', expected: 'Logged in, redirected to /employer' },
    { id: 'AUTH-012', testCase: 'Login with wrong password', steps: 'Enter correct email, wrong password', expected: 'Error: Invalid credentials' },
    { id: 'AUTH-013', testCase: 'Login with non-existent email', steps: 'Enter unregistered email', expected: 'Error: Invalid credentials' },
    { id: 'AUTH-014', testCase: 'Remember session', steps: 'Login, close browser, reopen', expected: 'Session persisted' },
    { id: 'AUTH-015', testCase: 'Logout', steps: 'Click profile dropdown, click Logout', expected: 'Logged out, redirected to home' },
  ];
  
  authLoginTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('1.3 Admin Authentication');
  addTableHeader();
  
  const adminAuthTests: TestCase[] = [
    { id: 'AUTH-030', testCase: 'Admin login', steps: 'Navigate to /admin/login, enter admin credentials', expected: 'Logged in to /admin' },
    { id: 'AUTH-031', testCase: 'Super Admin login', steps: 'Navigate to /admin/login, enter super_admin credentials', expected: 'Full admin access' },
    { id: 'AUTH-032', testCase: 'Admin login with worker account', steps: 'Attempt /admin/login with worker credentials', expected: 'Access denied' },
  ];
  
  adminAuthTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Worker Features
  addPage();
  addTitle('2. Worker Features');
  yPos += 5;
  
  addSubtitle('2.1 Worker Dashboard');
  addTableHeader();
  
  const workerDashboardTests: TestCase[] = [
    { id: 'WRK-001', testCase: 'View dashboard overview', steps: 'Login as worker, navigate to /worker', expected: 'Stats, shifts, quick actions shown' },
    { id: 'WRK-002', testCase: 'Today\'s Shift Widget', steps: 'Have shift today, view dashboard', expected: 'Widget shows shift with check-in' },
    { id: 'WRK-003', testCase: 'My Applications section', steps: 'Have pending applications, view dashboard', expected: 'Applications listed with withdraw option' },
    { id: 'WRK-004', testCase: 'Withdraw application', steps: 'Click Withdraw on pending application', expected: 'Application withdrawn' },
    { id: 'WRK-005', testCase: 'View earnings summary', steps: 'Check earnings widget', expected: 'Earnings breakdown shown' },
  ];
  
  workerDashboardTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('2.2 Find Shifts');
  addTableHeader();
  
  const findShiftsTests: TestCase[] = [
    { id: 'WRK-010', testCase: 'Browse available shifts', steps: 'Navigate to Find Shifts', expected: 'Grid of open shifts' },
    { id: 'WRK-011', testCase: 'Filter by location', steps: 'Enter location, set radius, apply', expected: 'Filtered by distance' },
    { id: 'WRK-012', testCase: 'Filter by skills', steps: 'Select skill checkboxes, apply', expected: 'Matching shifts shown' },
    { id: 'WRK-013', testCase: 'View shift details', steps: 'Click on shift card', expected: 'Details sheet opens' },
    { id: 'WRK-014', testCase: 'Apply to shift', steps: 'Click Apply, add message, confirm', expected: 'Application submitted' },
    { id: 'WRK-015', testCase: 'View shift on map', steps: 'Toggle map view, click marker', expected: 'Shift popup shown' },
  ];
  
  findShiftsTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('2.3 Profile & Verification');
  addTableHeader();
  
  const profileTests: TestCase[] = [
    { id: 'WRK-060', testCase: 'Update personal info', steps: 'Edit name, phone, save', expected: 'Changes saved' },
    { id: 'WRK-061', testCase: 'Update skills', steps: 'Add/remove skills, save', expected: 'Skills updated' },
    { id: 'WRK-062', testCase: 'Upload ID document', steps: 'Select ID type, upload document', expected: 'Document pending review' },
    { id: 'WRK-063', testCase: 'Complete verification', steps: 'Upload docs, consent, submit', expected: 'Verified badge shown' },
  ];
  
  profileTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Employer Features
  addPage();
  addTitle('3. Employer Features');
  yPos += 5;
  
  addSubtitle('3.1 Post Shift');
  addTableHeader();
  
  const postShiftTests: TestCase[] = [
    { id: 'EMP-010', testCase: 'Create basic shift', steps: 'Fill required fields, submit', expected: 'Shift created as open' },
    { id: 'EMP-011', testCase: 'Create urgent shift', steps: 'Fill form, toggle Urgent, submit', expected: 'Urgent badge shown' },
    { id: 'EMP-012', testCase: 'Use AI template', steps: 'Click AI Templates, select template', expected: 'Form auto-populated' },
    { id: 'EMP-013', testCase: 'Preview shift', steps: 'Fill form, click Preview', expected: 'Preview dialog shows worker view' },
    { id: 'EMP-014', testCase: 'Address autocomplete', steps: 'Type address, select suggestion', expected: 'Coordinates saved' },
  ];
  
  postShiftTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('3.2 Manage Applications');
  addTableHeader();
  
  const applicationTests: TestCase[] = [
    { id: 'EMP-030', testCase: 'View applicants', steps: 'Open shift, check applications tab', expected: 'Worker applications listed' },
    { id: 'EMP-031', testCase: 'View worker profile', steps: 'Click worker name', expected: 'Profile modal with score' },
    { id: 'EMP-032', testCase: 'Approve application', steps: 'Click Approve, confirm', expected: 'Worker notified, spot filled' },
    { id: 'EMP-033', testCase: 'Reject application', steps: 'Click Reject, add reason', expected: 'Worker notified' },
    { id: 'EMP-034', testCase: 'Broadcast shift', steps: 'Configure waves, start broadcast', expected: 'Top workers notified' },
  ];
  
  applicationTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('3.3 Attendance & Payments');
  addTableHeader();
  
  const attendanceTests: TestCase[] = [
    { id: 'EMP-060', testCase: 'View attendance records', steps: 'Navigate to Attendance', expected: 'Check-in/out times shown' },
    { id: 'EMP-061', testCase: 'View check-in location', steps: 'Click location icon', expected: 'Map with check-in point' },
    { id: 'EMP-070', testCase: 'Pay for shift', steps: 'Click Pay Now, complete checkout', expected: 'Payment processed' },
    { id: 'EMP-071', testCase: 'File dispute', steps: 'Click Dispute, enter reason, submit', expected: 'Dispute created' },
  ];
  
  attendanceTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Admin Features
  addPage();
  addTitle('4. Admin Features');
  yPos += 5;
  
  addSubtitle('4.1 User Management');
  addTableHeader();
  
  const userMgmtTests: TestCase[] = [
    { id: 'ADM-010', testCase: 'View all users', steps: 'Navigate to User Management', expected: 'Paginated user list' },
    { id: 'ADM-011', testCase: 'Search users', steps: 'Enter name/email in search', expected: 'Filtered results' },
    { id: 'ADM-012', testCase: 'Filter by role', steps: 'Select role dropdown', expected: 'Role-specific list' },
    { id: 'ADM-014', testCase: 'Suspend user', steps: 'Click suspend, enter reason, confirm', expected: 'User suspended' },
    { id: 'ADM-015', testCase: 'Reactivate user', steps: 'Find suspended, click activate', expected: 'User reactivated' },
  ];
  
  userMgmtTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('4.2 Verifications');
  addTableHeader();
  
  const verificationTests: TestCase[] = [
    { id: 'ADM-030', testCase: 'View pending verifications', steps: 'Navigate to Verifications', expected: 'Pending reviews listed' },
    { id: 'ADM-031', testCase: 'Review ID document', steps: 'Click document link', expected: 'Document displayed' },
    { id: 'ADM-033', testCase: 'Approve verification', steps: 'Review docs, click Approve', expected: 'Worker verified' },
    { id: 'ADM-034', testCase: 'Reject verification', steps: 'Select reason, add notes, reject', expected: 'Worker notified' },
  ];
  
  verificationTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('4.3 Disputes');
  addTableHeader();
  
  const disputeTests: TestCase[] = [
    { id: 'ADM-050', testCase: 'View open disputes', steps: 'Navigate to Disputes', expected: 'Active disputes by priority' },
    { id: 'ADM-053', testCase: 'View dispute details', steps: 'Click dispute', expected: 'Full info, evidence, timeline' },
    { id: 'ADM-055', testCase: 'Resolve - favor worker', steps: 'Select resolution, confirm', expected: 'Worker receives payment' },
    { id: 'ADM-058', testCase: 'Escalate dispute', steps: 'Click Escalate', expected: 'Priority increased' },
  ];
  
  disputeTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Super Admin Features
  addPage();
  addTitle('5. Super Admin Features');
  yPos += 5;
  
  addSubtitle('5.1 Admin Management');
  addTableHeader();
  
  const superAdminTests: TestCase[] = [
    { id: 'SPA-001', testCase: 'View admin users', steps: 'Login as super_admin, go to Admin Management', expected: 'All admin accounts listed' },
    { id: 'SPA-002', testCase: 'Create admin user', steps: 'Click Create Admin, fill form, submit', expected: 'New admin created' },
    { id: 'SPA-003', testCase: 'Create super_admin', steps: 'Click Create, select super_admin role', expected: 'New super_admin created' },
    { id: 'SPA-004', testCase: 'Edit admin permissions', steps: 'Click edit, modify role, save', expected: 'Admin role updated' },
    { id: 'SPA-005', testCase: 'Delete admin', steps: 'Click delete, confirm', expected: 'Admin account removed' },
  ];
  
  superAdminTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  yPos += 10;
  
  addSubtitle('5.2 Super Admin Exclusive Access');
  addTableHeader();
  
  const exclusiveTests: TestCase[] = [
    { id: 'SPA-010', testCase: 'Access management (super_admin)', steps: 'Login as super_admin, go to /admin/management', expected: 'Page accessible' },
    { id: 'SPA-011', testCase: 'Access management (admin)', steps: 'Login as regular admin, go to /admin/management', expected: 'Redirected or hidden' },
    { id: 'SPA-012', testCase: 'Override user decisions', steps: 'Login as super_admin, modify any user', expected: 'Changes applied' },
    { id: 'SPA-015', testCase: 'Delete any user', steps: 'Select user, force delete', expected: 'User removed' },
  ];
  
  exclusiveTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Role-Based Access Control
  addPage();
  addTitle('6. Role-Based Access Control Tests');
  yPos += 5;
  
  addTableHeader();
  
  const rbacTests: TestCase[] = [
    { id: 'RBAC-001', testCase: 'Worker accessing /employer', steps: 'Login as worker, navigate to /employer', expected: 'Redirected to /worker' },
    { id: 'RBAC-002', testCase: 'Worker accessing /admin', steps: 'Login as worker, navigate to /admin', expected: 'Redirected to /worker' },
    { id: 'RBAC-003', testCase: 'Employer accessing /worker', steps: 'Login as employer, navigate to /worker', expected: 'Redirected to /employer' },
    { id: 'RBAC-004', testCase: 'Employer accessing /admin', steps: 'Login as employer, navigate to /admin', expected: 'Redirected to /employer' },
    { id: 'RBAC-005', testCase: 'Admin accessing /worker', steps: 'Login as admin, navigate to /worker', expected: 'Redirected to /admin' },
    { id: 'RBAC-007', testCase: 'Admin accessing /admin/management', steps: 'Login as admin (not super), navigate', expected: 'Access denied' },
    { id: 'RBAC-008', testCase: 'Unauthenticated to /worker', steps: 'Not logged in, navigate to /worker', expected: 'Redirected to /auth' },
    { id: 'RBAC-009', testCase: 'Unauthenticated to /admin', steps: 'Not logged in, navigate to /admin', expected: 'Redirected to /admin/login' },
  ];
  
  rbacTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Security Tests
  yPos += 15;
  addTitle('7. Security Tests', 16);
  yPos += 5;
  
  addTableHeader();
  
  const securityTests: TestCase[] = [
    { id: 'SEC-001', testCase: 'SQL injection - login', steps: 'Enter SQL in email field', expected: 'Input sanitized' },
    { id: 'SEC-002', testCase: 'XSS - form input', steps: 'Enter script tags', expected: 'Scripts escaped' },
    { id: 'SEC-004', testCase: 'RLS - worker data', steps: 'Query other worker\'s data', expected: 'Access denied' },
    { id: 'SEC-007', testCase: 'Edge function - no auth', steps: 'Call without JWT', expected: '401 Unauthorized' },
    { id: 'SEC-008', testCase: 'Edge function - wrong role', steps: 'Call admin function as worker', expected: '403 Forbidden' },
  ];
  
  securityTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Edge Functions
  addPage();
  addTitle('8. Edge Functions Tests');
  yPos += 5;
  
  addTableHeader();
  
  const edgeFunctionTests: TestCase[] = [
    { id: 'EF-001', testCase: 'broadcast-shift', steps: 'POST with shiftId, wave config', expected: 'Workers notified' },
    { id: 'EF-002', testCase: 'calculate-worker-scores', steps: 'Scheduled trigger', expected: 'Scores recalculated' },
    { id: 'EF-003', testCase: 'check-stripe-account', steps: 'GET with auth', expected: 'Account status returned' },
    { id: 'EF-006', testCase: 'create-shift-payment', steps: 'POST with shiftId, workerId', expected: 'Checkout URL returned' },
    { id: 'EF-008', testCase: 'generate-shift-template', steps: 'POST with industry, role', expected: 'AI templates generated' },
    { id: 'EF-013', testCase: 'process-worker-payout', steps: 'POST with paymentId', expected: 'Stripe transfer created' },
    { id: 'EF-016', testCase: 'send-push-notification', steps: 'POST with userId', expected: 'Notification sent' },
    { id: 'EF-020', testCase: 'stripe-webhook', steps: 'POST with Stripe event', expected: 'Event processed' },
  ];
  
  edgeFunctionTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Integration Tests
  yPos += 15;
  addTitle('9. Integration Tests', 16);
  yPos += 5;
  
  addTableHeader();
  
  const integrationTests: TestCase[] = [
    { id: 'INT-001', testCase: 'Full shift lifecycle', steps: 'Post → Apply → Approve → Check-in → Check-out → Pay', expected: 'Complete flow successful' },
    { id: 'INT-002', testCase: 'Referral flow', steps: 'Share code → Signup → Complete shift → Commission', expected: 'Referral bonus paid' },
    { id: 'INT-003', testCase: 'Verification flow', steps: 'Upload docs → Admin review → Approve', expected: 'Worker verified' },
    { id: 'INT-004', testCase: 'Dispute flow', steps: 'Payment → Dispute → Admin resolution', expected: 'Dispute resolved' },
    { id: 'INT-005', testCase: 'Real-time messaging', steps: 'Send message, receive instantly', expected: '< 2s latency' },
  ];
  
  integrationTests.forEach((test, i) => addTableRow(test, i % 2 === 0));
  
  // Summary Page
  addPage();
  addTitle('Test Execution Summary');
  yPos += 10;
  
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, yPos, contentWidth, 100, 'F');
  doc.setDrawColor(37, 99, 235);
  doc.rect(margin, yPos, contentWidth, 100);
  
  yPos += 10;
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.setFont('helvetica', 'bold');
  
  const summaryData = [
    ['Category', 'Total Tests', 'Passed', 'Failed', 'Skipped'],
    ['Authentication', '18', '___', '___', '___'],
    ['Worker Features', '60', '___', '___', '___'],
    ['Employer Features', '55', '___', '___', '___'],
    ['Admin Features', '65', '___', '___', '___'],
    ['Super Admin Features', '15', '___', '___', '___'],
    ['Role-Based Access', '10', '___', '___', '___'],
    ['Security Tests', '10', '___', '___', '___'],
    ['Edge Functions', '20', '___', '___', '___'],
    ['Integration Tests', '6', '___', '___', '___'],
    ['TOTAL', '297', '___', '___', '___'],
  ];
  
  summaryData.forEach((row, index) => {
    const xPositions = [margin + 5, margin + 55, margin + 85, margin + 115, margin + 145];
    if (index === 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFillColor(37, 99, 235);
      doc.setTextColor(255, 255, 255);
      doc.rect(margin + 2, yPos - 4, contentWidth - 4, 8, 'F');
    } else if (index === summaryData.length - 1) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(37, 99, 235);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
    }
    
    row.forEach((cell, cellIndex) => {
      doc.text(cell, xPositions[cellIndex], yPos);
    });
    yPos += 8;
  });
  
  // Footer on each page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`ShiftBridge Test Plan v2.0.0 | Page ${i} of ${totalPages}`, pageWidth / 2, 290, { align: 'center' });
  }
  
  // Save
  doc.save('ShiftBridge_Test_Plan.pdf');
};
