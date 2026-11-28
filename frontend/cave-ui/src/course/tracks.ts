export interface CourseModule {
  title: string;
  lessons: string[];
}

export interface CourseTrack {
  id: string;
  title: string;
  modules: CourseModule[];
}

export const tracks: CourseTrack[] = [
  {
    id: "operator_bootcamp",
    title: "Operator Bootcamp",
    modules: [
      {
        title: "Cave Cockpit Baseline",
        lessons: [
          "Verify clean browser render without white screen",
          "Prepare chamber and character state hooks",
        ],
      },
    ],
  },
];
