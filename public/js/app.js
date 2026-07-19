// Main Application Logic
let currentUser = null;

// Mobile sidebar toggle
function toggleMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.mobile-overlay');

    if (sidebar && overlay) {
        sidebar.classList.toggle('mobile-open');
        overlay.classList.toggle('active');

        // Block body scroll when sidebar is open
        if (sidebar.classList.contains('mobile-open')) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // Load user data
    try {
        currentUser = await API.getCurrentUser();
        window.currentUser = currentUser; // Make globally accessible
        initApp();
    } catch (error) {
        // Not authenticated, redirect to auth page
        window.location.href = '/login';
    }
});

function initApp() {
    // Update user info in topbar
    document.getElementById('user-name').textContent = currentUser.name;
    document.getElementById('user-avatar').src = currentUser.profilePicture || '/assets/default-user.png';

    // Initialize notification system with current user ID
    if (window.NotificationSystem) {
        NotificationSystem.init(currentUser._id);
    }

    // Hide workouts tab for coaches
    if (currentUser.role === 'coach') {
        const workoutsLink = document.querySelector('a[data-tab="workouts"]');
        if (workoutsLink && workoutsLink.parentElement) {
            workoutsLink.parentElement.style.display = 'none';
        }
    }

    // Setup navigation - find anchor tags with data-tab
    const navLinks = document.querySelectorAll('.sidebar-menu a[data-tab]');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();

            // Update active state
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            // Load tab content
            const tab = link.getAttribute('data-tab');
            loadTab(tab);

            // Close mobile sidebar if open
            const sidebar = document.querySelector('.sidebar');
            const overlay = document.querySelector('.mobile-overlay');
            if (sidebar && sidebar.classList.contains('mobile-open')) {
                sidebar.classList.remove('mobile-open');
                overlay.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    });

    // Load default tab
    loadTab('dashboard');
}

function logout() {
    // Clear user-specific notifications
    if (window.NotificationSystem) {
        NotificationSystem.clearNotifications();
    }

    API.logout().then(() => {
        window.location.href = '/login';
    }).catch(error => {
        console.error('Logout error:', error);
        window.location.href = '/login';
    });
}

async function loadTab(tab) {
    const contentArea = document.getElementById('content-area');
    if (!contentArea) return;

    contentArea.innerHTML = '<div class="spinner"></div>';

    const pageTitles = {
        dashboard: 'Dashboard',
        workouts: 'Allenamenti',
        social: 'Social Feed',
        map: 'Trova Palestra',
        coach: 'Trova Coach',
        chat: 'Chat',
        profile: 'Profilo'
    };

    document.title = `${pageTitles[tab]} - MyWorkoutPlan`;

    // Update page title in topbar
    const pageTitle = document.getElementById('page-title');
    if (pageTitle) {
        pageTitle.textContent = pageTitles[tab] || 'Dashboard';
    }

    switch (tab) {
        case 'dashboard':
            await DashboardComponent.render(contentArea, currentUser);
            break;
        case 'workouts':
            await WorkoutsComponent.render(contentArea);
            break;
        case 'social':
            await SocialComponent.render(contentArea);
            break;
        case 'map':
            await MapComponent.render(contentArea);
            break;
        case 'coach':
            await CoachComponent.render(contentArea);
            break;
        case 'chat':
            await ChatComponent.render(contentArea, currentUser);
            break;
        case 'profile':
            await ProfileComponent.render(contentArea, currentUser);
            break;
        default:
            contentArea.innerHTML = '<p>Contenuto non trovato</p>';
    }
}
