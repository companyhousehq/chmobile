import { fireEvent, render, screen } from "@testing-library/react-native";
import Start from "../../app/(app)/start";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn() }) }));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/auth/SessionProvider", () => ({ useSession: () => ({ signOut: jest.fn() }) }));

// A user with no company or workspace has no You tab (D4), so the start screen
// is their only way to account details and to security.
describe("Start", () => {
  beforeEach(() => mockPush.mockReset());

  it("opens account details", async () => {
    await render(<Start />);
    await fireEvent.press(screen.getByText("Account details"));
    expect(mockPush).toHaveBeenCalledWith("/account");
  });

  it("opens security: two-factor, sessions and app lock", async () => {
    await render(<Start />);
    await fireEvent.press(screen.getByText("Security"));
    expect(mockPush).toHaveBeenCalledWith("/security");
  });
});
