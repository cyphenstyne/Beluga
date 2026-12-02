export const ROUTES = {
	public: {
		home: "/",
		login: "/login",
		register: "/register",
	},
	student: {
		courses: "/student/courses",
		helperAi: "/student/helper-ai",
		dashboard: "/student/dashboard",
		profile: "/student/profile",
		allRoles: "/student/roles",
	},
	provider: {
		courses: "/provider/courses",
		trainers: "/provider/trainers",
		allRoles: "/provider/roles",
		profile: "/provider/profile",
	},
	admin: {
		pendingReview: "/admin/pending-review",
		kicked: "/admin/kicked",
		students: "/admin/students",
		courseProviders: "/admin/course-providers",
	},
} as const;
