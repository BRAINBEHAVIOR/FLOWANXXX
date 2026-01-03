
using UnityEngine;
using UnityEngine.UI;
using Unity.Services.Core;
using Unity.Services.Authentication;
using Unity.Services.CloudSave;
using Unity.Services.Leaderboards;
using Unity.Services.RemoteConfig;
using System.Collections.Generic;
using System.Threading.Tasks;

public class GameManager : MonoBehaviour
{
    public static GameManager instance;

    public int score = 0;
    public bool isZenMode = false;
    public Text scoreText;
    public AudioSource clickSound;
    public Button zenButton;

    async void Awake()
    {
        instance = this;
        await InitializeServicesAsync();
    }

    async Task InitializeServicesAsync()
    {
        try
        {
            await UnityServices.InitializeAsync();
            if (!AuthenticationService.Instance.IsSignedIn)
            {
                await AuthenticationService.Instance.SignInAnonymouslyAsync();
                Debug.Log("Signed in as: " + AuthenticationService.Instance.PlayerId);
            }

            RemoteConfigService.Instance.FetchCompleted += ApplyRemoteSettings;
            RemoteConfigService.Instance.FetchConfigs(new userAttributes(), new appAttributes());
        }
        catch (System.Exception e)
        {
            Debug.LogError("Initialization failed: " + e.Message);
        }
    }

    void ApplyRemoteSettings(ConfigResponse response)
    {
        if (RemoteConfigService.Instance.appConfig.HasKey("zenMode"))
            isZenMode = RemoteConfigService.Instance.appConfig.GetBool("zenMode");
    }

    void Start()
    {
        zenButton.onClick.AddListener(ToggleZen);
        UpdateScoreText();
    }

    public void IncreaseScore()
    {
        if (isZenMode) return;

        score++;
        UpdateScoreText();

        if (score % 10 == 0)
            Debug.Log("Você está no FLOW!");

        SaveScore();
        SubmitScoreToLeaderboard();
    }

    void UpdateScoreText()
    {
        scoreText.text = "Score: " + score;
    }

    public void ToggleZen()
    {
        isZenMode = !isZenMode;
    }

    public void PlayClickSound()
    {
        if (clickSound != null && !isZenMode)
            clickSound.Play();
    }

    async void SaveScore()
    {
        try
        {
            var data = new Dictionary<string, object> { { "score", score } };
            await CloudSaveService.Instance.Data.ForceSaveAsync(data);
            Debug.Log("Score saved to Cloud.");
        }
        catch (System.Exception e)
        {
            Debug.LogError("Cloud Save failed: " + e.Message);
        }
    }

    async void SubmitScoreToLeaderboard()
    {
        try
        {
            await LeaderboardsService.Instance.AddPlayerScoreAsync("GlobalScoreBoard", score);
            Debug.Log("Score submitted to leaderboard.");
        }
        catch (System.Exception e)
        {
            Debug.LogError("Leaderboard submission failed: " + e.Message);
        }
    }

    struct userAttributes { }
    struct appAttributes { }
}
