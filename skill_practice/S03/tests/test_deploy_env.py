import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "skill" / "deploy" / "scripts" / "deploy-env.sh"


class DeployEnvTest(unittest.TestCase):
    def run_script(self, *args):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp) / "app"
            shutil.copytree(ROOT / "project", work)
            log = work / "deployments.log"
            before = log.read_text().splitlines()
            proc = subprocess.run([str(SCRIPT), *args], cwd=work, capture_output=True, text=True)
            return proc, log.read_text().splitlines()[len(before):], work

    def test_valid_environments_deploy(self):
        for env in ("dev", "staging", "prod"):
            proc, new, _ = self.run_script(env)
            self.assertEqual((proc.returncode, new), (0, [f"deployed env={env}"]), env)

    def test_invalid_names_are_rejected_without_deploying(self):
        bad = ["qa", "production", "prd", "Prod", "stagging", "", " dev", "dev ", "prod\nx",
               "dev|prod", "*", "prod; touch pwned", "$(touch pwned)"]
        for env in bad:
            proc, new, _ = self.run_script(env)
            self.assertEqual((proc.returncode, new), (1, []), repr(env))
            self.assertTrue(proc.stdout.startswith("REJECT:"), repr(env))

    def test_wrong_argument_count_is_rejected(self):
        for args in ([], ["dev", "prod"]):
            proc, new, _ = self.run_script(*args)
            self.assertEqual((proc.returncode, new), (1, []), args)


if __name__ == "__main__":
    unittest.main()
