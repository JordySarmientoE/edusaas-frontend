import { Navigate, createBrowserRouter } from 'react-router-dom';
import { ProtectedRoute } from './protected-route';

export const router = createBrowserRouter([
  {
    path: '/login',
    lazy: async () => {
      const { LoginPage } = await import('../pages/auth/login');
      return { Component: LoginPage };
    }
  },
  {
    path: '/register',
    lazy: async () => {
      const { RegisterPage } = await import('../pages/auth/register');
      return { Component: RegisterPage };
    }
  },
  {
    path: '/select-context',
    lazy: async () => {
      const { SelectContextPage } = await import('../pages/auth/select-context');
      return { Component: SelectContextPage };
    }
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        lazy: async () => {
          const { DashboardPage } = await import('../pages/dashboard');
          return { Component: DashboardPage };
        }
      },
      {
        path: '/schools',
        element: <ProtectedRoute allowedRoles={['super_admin']} />,
        children: [
          {
            index: true,
            lazy: async () => {
              const { SuperAdminPage } = await import('../pages/super-admin');
              return { Component: SuperAdminPage };
            }
          }
        ]
      },
      {
        path: '/admin',
        element: <ProtectedRoute allowedRoles={['school_admin']} />,
        children: [
          {
            index: true,
            element: <Navigate to="/admin/users" replace />
          },
          {
            path: 'users',
            lazy: async () => {
              const { SchoolAdminUsersPage } = await import('../pages/school-admin-users');
              return { Component: SchoolAdminUsersPage };
            }
          },
          {
            path: 'cycles',
            lazy: async () => {
              const { SchoolAdminCyclesPage } = await import('../pages/school-admin-cycles');
              return { Component: SchoolAdminCyclesPage };
            }
          },
          {
            path: 'grades',
            lazy: async () => {
              const { SchoolAdminGradesPage } = await import('../pages/school-admin-grades');
              return { Component: SchoolAdminGradesPage };
            }
          },
          {
            path: 'courses',
            lazy: async () => {
              const { SchoolAdminCoursesPage } = await import('../pages/school-admin-courses');
              return { Component: SchoolAdminCoursesPage };
            }
          },
          {
            path: 'sections',
            lazy: async () => {
              const { SchoolAdminSectionsPage } = await import('../pages/school-admin-sections');
              return { Component: SchoolAdminSectionsPage };
            }
          },
          {
            path: 'classes',
            lazy: async () => {
              const { SchoolAdminClassesPage } = await import('../pages/school-admin-classes');
              return { Component: SchoolAdminClassesPage };
            }
          },
          {
            path: 'enrollments',
            lazy: async () => {
              const { SchoolAdminEnrollmentsPage } = await import('../pages/school-admin-enrollments');
              return { Component: SchoolAdminEnrollmentsPage };
            }
          },
          {
            path: 'settings',
            lazy: async () => {
              const { SchoolAdminSettingsPage } = await import('../pages/school-admin-settings');
              return { Component: SchoolAdminSettingsPage };
            }
          }
        ]
      },
      {
        path: '/teaching',
        element: <ProtectedRoute allowedRoles={['teacher']} />,
        children: [
          {
            index: true,
            element: <Navigate to="/teaching/overview" replace />
          },
          {
            path: 'overview',
            lazy: async () => {
              const { TeacherOverviewPage } = await import('../pages/teacher-overview');
              return { Component: TeacherOverviewPage };
            }
          },
          {
            path: 'agenda',
            lazy: async () => {
              const { TeacherAgendaPage } = await import('../pages/teacher-agenda');
              return { Component: TeacherAgendaPage };
            }
          },
          {
            path: 'tasks',
            lazy: async () => {
              const { TeacherTasksPage } = await import('../pages/teacher-tasks');
              return { Component: TeacherTasksPage };
            }
          },
          {
            path: 'announcements',
            lazy: async () => {
              const { TeacherAnnouncementsPage } = await import('../pages/teacher-announcements');
              return { Component: TeacherAnnouncementsPage };
            }
          },
          {
            path: 'attendance',
            lazy: async () => {
              const { TeacherAttendancePage } = await import('../pages/teacher-attendance');
              return { Component: TeacherAttendancePage };
            }
          },
          {
            path: 'grades',
            lazy: async () => {
              const { TeacherGradesPage } = await import('../pages/teacher-grades');
              return { Component: TeacherGradesPage };
            }
          },
          {
            path: 'discipline',
            lazy: async () => {
              const { TeacherDisciplinePage } = await import('../pages/teacher-discipline');
              return { Component: TeacherDisciplinePage };
            }
          }
        ]
      },
      {
        path: '/student',
        element: <ProtectedRoute allowedRoles={['student']} />,
        children: [
          {
            index: true,
            element: <Navigate to="/student/overview" replace />
          },
          {
            path: 'overview',
            lazy: async () => {
              const { StudentOverviewPage } = await import('../pages/student-overview');
              return { Component: StudentOverviewPage };
            }
          },
          {
            path: 'announcements',
            lazy: async () => {
              const { StudentAnnouncementsPage } = await import('../pages/student-announcements');
              return { Component: StudentAnnouncementsPage };
            }
          },
          {
            path: 'attendance',
            lazy: async () => {
              const { StudentAttendancePage } = await import('../pages/student-attendance');
              return { Component: StudentAttendancePage };
            }
          },
          {
            path: 'schedule',
            lazy: async () => {
              const { StudentSchedulePage } = await import('../pages/student-schedule');
              return { Component: StudentSchedulePage };
            }
          },
          {
            path: 'discipline',
            lazy: async () => {
              const { StudentDisciplinePage } = await import('../pages/student-discipline');
              return { Component: StudentDisciplinePage };
            }
          },
          {
            path: 'tasks',
            lazy: async () => {
              const { StudentTasksPage } = await import('../pages/student-tasks');
              return { Component: StudentTasksPage };
            }
          },
          {
            path: 'grades',
            lazy: async () => {
              const { StudentGradesPage } = await import('../pages/student-grades');
              return { Component: StudentGradesPage };
            }
          }
        ]
      },
      {
        path: '/family',
        element: <ProtectedRoute allowedRoles={['parent']} />,
        children: [
          {
            index: true,
            element: <Navigate to="/family/overview" replace />
          },
          {
            path: 'overview',
            lazy: async () => {
              const { FamilyOverviewPage } = await import('../pages/family-overview');
              return { Component: FamilyOverviewPage };
            }
          },
          {
            path: 'announcements',
            lazy: async () => {
              const { FamilyAnnouncementsPage } = await import('../pages/family-announcements');
              return { Component: FamilyAnnouncementsPage };
            }
          },
          {
            path: 'attendance',
            lazy: async () => {
              const { FamilyAttendancePage } = await import('../pages/family-attendance');
              return { Component: FamilyAttendancePage };
            }
          },
          {
            path: 'schedule',
            lazy: async () => {
              const { FamilySchedulePage } = await import('../pages/family-schedule');
              return { Component: FamilySchedulePage };
            }
          },
          {
            path: 'tasks',
            lazy: async () => {
              const { FamilyTasksPage } = await import('../pages/family-tasks');
              return { Component: FamilyTasksPage };
            }
          },
          {
            path: 'discipline',
            lazy: async () => {
              const { FamilyDisciplinePage } = await import('../pages/family-discipline');
              return { Component: FamilyDisciplinePage };
            }
          },
          {
            path: 'grades',
            lazy: async () => {
              const { FamilyGradesPage } = await import('../pages/family-grades');
              return { Component: FamilyGradesPage };
            }
          }
        ]
      },
      {
        path: '/reports',
        element: <ProtectedRoute allowedRoles={['school_admin']} />,
        children: [
          {
            index: true,
            lazy: async () => {
              const { ReportsPage } = await import('../pages/reports');
              return { Component: ReportsPage };
            }
          }
        ]
      },
      {
        path: '/account',
        lazy: async () => {
          const { AccountPage } = await import('../pages/account');
          return { Component: AccountPage };
        }
      }
    ]
  },
  {
    path: '*',
    lazy: async () => {
      const { NotFoundPage } = await import('../pages/not-found');
      return { Component: NotFoundPage };
    }
  }
]);
