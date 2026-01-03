
using UnityEngine;
using UnityEngine.UI;

public class LoopedGameManager : MonoBehaviour
{
    public static LoopedGameManager instance;

    public int score = 0;
    public bool isZenMode = false;
    public Text scoreText;
    public Button zenButton;
    public AudioSource clickSound;

    void Awake()
    {
        instance = this;
    }

    void Start()
    {
        UpdateScoreText();
        zenButton.onClick.AddListener(ToggleZen);
    }

    public void OnLoopTap(bool perfectHit)
    {
        if (perfectHit && !isZenMode)
        {
            score++;
            UpdateScoreText();
        }

        if (clickSound != null)
            clickSound.Play();
    }

    void ToggleZen()
    {
        isZenMode = !isZenMode;
        Debug.Log("Zen Mode: " + isZenMode);
    }

    void UpdateScoreText()
    {
        if (scoreText != null)
            scoreText.text = "Score: " + score;
    }
}
