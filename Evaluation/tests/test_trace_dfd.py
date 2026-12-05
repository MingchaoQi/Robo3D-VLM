import unittest
import numpy as np
from bench.trace_dfd import discrete_frechet_xyz


class TestDFD(unittest.TestCase):
    def test_identity_translation_and_order(self):
        p = np.array([[0., 0., 1.], [1., 0., 1.], [2., 0., 1.]])
        self.assertEqual(discrete_frechet_xyz(p, p), 0.)
        self.assertAlmostEqual(discrete_frechet_xyz(p, p + [0, .03, .04]), .05)
        self.assertEqual(discrete_frechet_xyz(p, p[::-1]), 2.)

    def test_nonuniform_sampling_uses_monotone_matching(self):
        p = [[0, 0, 1], [0, 0, 1], [1, 0, 1], [2, 0, 1]]
        q = [[0, 0, 1], [1, 0, 1], [2, 0, 1], [2, 0, 1]]
        self.assertEqual(discrete_frechet_xyz(p, q), 0.)

    def test_against_exhaustive_couplings(self):
        rng = np.random.default_rng(12)
        for _ in range(20):
            a, b = rng.normal(size=(3, 3)), rng.normal(size=(4, 3))
            d = np.linalg.norm(a[:, None] - b[None], axis=-1)
            def walk(i, j, maximum):
                maximum = max(maximum, d[i, j])
                if (i, j) == (2, 3):
                    return maximum
                return min(walk(i+di, j+dj, maximum) for di, dj in [(1, 0), (0, 1), (1, 1)]
                           if i+di < 3 and j+dj < 4)
            self.assertAlmostEqual(discrete_frechet_xyz(a, b), walk(0, 0, 0.))

    def test_invalid(self):
        for p in [[], [[1, 2]], [[0, 0, float('nan')]]]:
            with self.assertRaises(ValueError):
                discrete_frechet_xyz(p, [[0, 0, 1]])


if __name__ == '__main__':
    unittest.main()
